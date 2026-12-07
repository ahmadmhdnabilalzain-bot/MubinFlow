import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import {
  FACILITY_DETAIL, NETWORK_GARAGES, PHARMACIES,
} from "@payroll/demo-data/broker/extra-w15b";
import {
  addOnsOf, benefitRows, cardsOf, termsOf, TERMS_SAMPLE_NOTE,
} from "../../src/broker-portal/cover";
import { garagesFor, placesFor } from "../../src/broker-portal/network";
import { dirhamsToFils } from "../../src/broker-portal/pages/PortalClaims";
import {
  DEMO_HOUSEHOLD_ID, openClaims, openInvoices, renewalsDue, scopeFor,
} from "../../src/broker-portal/scope";
import { sampleDoc } from "../../src/broker-portal/docs";

const book = buildBrokerBook();
const demo = scopeFor(book, DEMO_HOUSEHOLD_ID)!;

/** Keys a client must never be able to reach in any portal record. */
const FORBIDDEN_KEY = new RegExp("commission|split|producer|handler|"
  + "staff|payee|salary|pay_?roll|rate_?bps|statement", "i");

function keysOf(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v !== null && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) { out.add(k); keysOf(x, out); }
  }
  return out;
}

describe("client scope: only the household's own records", () => {
  it("builds for the demo household and refuses unknown or company", () => {
    expect(demo).not.toBeNull();
    expect(scopeFor(book, "hh-nope")).toBeNull();
    expect(demo.policies.length).toBeGreaterThan(2);
    expect(demo.invoices.some((i) => !i.paid)).toBe(true);
  });

  it("never carries another household's clients, claims or messages", () => {
    for (const h of book.households) {
      const sc = scopeFor(book, h.id);
      if (!sc) continue;
      const mine = new Set([h.headId, h.spouseId, ...h.childIds]);
      const own = (id: string): boolean => mine.has(id);
      const ownPolicies = new Set(book.policies
        .filter((p) => own(p.clientId)).map((p) => p.id));
      for (const p of sc.policies) expect(ownPolicies.has(p.id)).toBe(true);
      const ownClaims = new Set(book.claims
        .filter((c) => own(c.clientId)).map((c) => c.id));
      for (const c of sc.claims) expect(ownClaims.has(c.id)).toBe(true);
      const ownMsgs = new Set(book.messages
        .filter((m) => own(m.clientId)).map((m) => m.id));
      for (const m of sc.messages) expect(ownMsgs.has(m.id)).toBe(true);
      const ownDocs = new Set(book.documents
        .filter((d) => own(d.clientId)).map((d) => d.id));
      for (const d of sc.documents) expect(ownDocs.has(d.id)).toBe(true);
      for (const x of sc.people) expect(own(x.id)).toBe(true);
    }
  });

  it("has no commission, split, staff or pay field anywhere", () => {
    for (const h of book.households) {
      const sc = scopeFor(book, h.id);
      if (!sc) continue;
      const bad = [...keysOf(sc)].filter((k) => FORBIDDEN_KEY.test(k));
      expect(bad).toEqual([]);
    }
  });

  it("names no staff member and no other client in any text", () => {
    const text = JSON.stringify(demo, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v);
    const others = book.clients.filter((c) => !demo.people
      .some((x) => x.id === c.id)).map((c) => c.name);
    for (const n of others) expect(text.includes(n)).toBe(false);
    expect(text).not.toMatch(/PB-01|SM-01|PR-0|AH-0|BO-0/);
  });

  it("works past due from the demo clock and the payments made", () => {
    for (const i of demo.invoices) {
      expect(i.dueFils >= 0n).toBe(true);
      expect(i.pastDue).toBe(i.dueFils > 0n && i.dueOn < demo.today);
      expect(i.paid).toBe(i.dueFils === 0n);
    }
    const open = openInvoices(demo);
    expect(open.every((i) => !i.paid)).toBe(true);
    for (let k = 1; k < open.length; k++) {
      expect(open[k - 1]!.dueOn <= open[k]!.dueOn).toBe(true);
    }
  });

  it("lists renewals within 45 days and open claims only", () => {
    for (const r of renewalsDue(demo)) {
      expect(r.daysToEnd).toBeGreaterThanOrEqual(0);
      expect(r.daysToEnd).toBeLessThanOrEqual(45);
    }
    for (const c of openClaims(demo)) {
      expect(["settled", "declined", "closed", "paid"]).not.toContain(c.status);
    }
  });
});

describe("my cover", () => {
  it("gives benefits, add-ons, cards and sample terms per policy", () => {
    for (const p of demo.policies.filter((x) => x.status === "live")) {
      const rows = benefitRows(book, p);
      expect(rows.length).toBeGreaterThan(2);
      for (const r of rows) {
        expect((r.text === undefined) !== (r.money === undefined)).toBe(true);
      }
      expect(cardsOf(p).length).toBeGreaterThan(0);
      expect(termsOf(p).length).toBeGreaterThan(2);
      if (p.line === "motor") expect(addOnsOf(book, p).length).toBe(6);
    }
    expect(TERMS_SAMPLE_NOTE).toMatch(/SAMPLE - fictional/);
  });

  it("makes a card per vehicle (motor) and per person (medical)", () => {
    const mot = demo.policies.find((p) => p.line === "motor")!;
    expect(cardsOf(mot).every((c) => c.kind === "vehicle")).toBe(true);
    expect(cardsOf(mot).length).toBe(mot.vehicles.length);
    const med = demo.policies.find((p) => p.line === "medical")!;
    expect(cardsOf(med).every((c) => c.kind === "person")).toBe(true);
    expect(cardsOf(med).length).toBe(med.people.length);
  });
});

describe("my network", () => {
  it("covers every facility with detail and filters by emirate", () => {
    for (const n of book.networks) {
      for (const f of n.facilities) expect(FACILITY_DETAIL[f.id]).toBeDefined();
    }
    const all = placesFor(book, "premier");
    expect(all.some((x) => x.kind === "pharmacy")).toBe(true);
    const dxb = placesFor(book, "premier", { emirate: "Dubai" });
    expect(dxb.length).toBeGreaterThan(0);
    expect(dxb.every((x) => x.emirate === "Dubai")).toBe(true);
  });

  it("filters by specialty and stays inside the tier", () => {
    const heart = placesFor(book, "standard", { specialty: "dental" });
    expect(heart.every((x) => x.specialties.includes("dental"))).toBe(true);
    const ess = placesFor(book, "essential");
    expect(ess.filter((x) => x.kind !== "pharmacy").every((x) =>
      x.id.startsWith("net-essential"))).toBe(true);
    expect(ess.filter((x) => x.kind === "pharmacy").every((x) =>
      PHARMACIES.find((y) => y.id === x.id)!.tiers.includes("essential")))
      .toBe(true);
  });

  it("sorts garages nearest first and splits agency from network", () => {
    const net = garagesFor(false, undefined);
    expect(net.every((g) => g.repair === "network")).toBe(true);
    for (let k = 1; k < net.length; k++) {
      expect(net[k - 1]!.km <= net[k]!.km).toBe(true);
    }
    expect(garagesFor(true, "Dubai").every((g) => g.repair === "agency"
      && g.emirate === "Dubai")).toBe(true);
    expect(NETWORK_GARAGES.every((g) => /Demo/.test(g.name))).toBe(true);
  });
});

describe("claims form and documents", () => {
  it("reads dirhams into fils or refuses", () => {
    expect(dirhamsToFils("1,250.5")).toBe(125050n);
    expect(dirhamsToFils("300")).toBe(30000n);
    expect(dirhamsToFils("abc")).toBeNull();
    expect(dirhamsToFils("1.234")).toBeNull();
    expect(dirhamsToFils("")).toBeNull();
  });

  it("makes a SAMPLE file with no commission or staff text", () => {
    for (const d of demo.documents) {
      const doc = sampleDoc(d, demo);
      const text = JSON.stringify(doc, (_k, v) =>
        typeof v === "bigint" ? v.toString() : v);
      expect(text).toMatch(/SAMPLE - fictional/);
      expect(text).not.toMatch(/commission|producer|handler/i);
    }
  });
});

describe("product language in the portal source", () => {
  const dir = join(__dirname, "../../src/broker-portal");
  const files = (d: string): string[] => readdirSync(d, {
    withFileTypes: true }).flatMap((e) => e.isDirectory()
    ? files(join(d, e.name)) : [join(d, e.name)]);
  it("never says approved, commission, fees from insurers or staff pay", () => {
    for (const f of files(dir).filter((x) => /\.tsx?$/.test(x))) {
      const raw = readFileSync(f, "utf8").replace(
        /^import[^;]*;/gm, "");
      expect(raw, f).not.toMatch(/approv/i);
      // Prose only: skip import lines and comments for the word list.
      const strings = raw.match(/"[^"\n]{3,}"|`[^`\n]{3,}`/g) ?? [];
      for (const s of strings) {
        expect(s, `${f}: ${s}`).not.toMatch(
          /commission|brokerage|payroll|salary|producer/i);
      }
    }
  });
});
