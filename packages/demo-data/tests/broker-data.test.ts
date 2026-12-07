import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mulDiv } from "@payroll/engine";
import { luhnOk } from "../src/fake-ids";
import { buildBrokerBook } from "../src/broker/book";
import { addDays, diffDays, fromDays, toDays } from "../src/broker/dates";
import {
  bookOfBusiness, clientProfile, crossSellGaps, lapsedPolicies,
  pastDueByClient, reconcileAll, reconcileStatement, renewalsDue,
} from "../src/broker/selectors";
import { BROKER_TODAY, IN_FORCE } from "../src/broker/types";
import {
  CLAIM_SETTINGS, motorClaimsPastTarget, PHOTO_ANGLES,
} from "../src/broker/motor-claims";
import { claimMessages, messagesToFile } from "../src/broker/selectors";

/**
 * Pins the broker data set (docs/broker/DATA.md lists the same numbers).
 * Money is whole fils; a change to a seed or a rule moves these on
 * purpose, and the doc moves with them.
 */
const book = buildBrokerBook();
const count = <T>(xs: readonly T[], f: (x: T) => string) => {
  const o: Record<string, number> = {};
  for (const x of xs) o[f(x)] = (o[f(x)] ?? 0) + 1;
  return o;
};
const total = (xs: readonly bigint[]): bigint =>
  xs.reduce((s, x) => s + x, 0n);

describe("broker data: determinism and purity", () => {
  it("two builds give the same data", () => {
    const again = buildBrokerBook();
    const j = (b: unknown) => JSON.stringify(b, (_, v) =>
      typeof v === "bigint" ? `${v}n` : v);
    expect(j(again)).toBe(j(book));
  });

  it("the demo today is Tuesday 27 October 2026", () => {
    expect(book.today).toBe("2026-10-27");
    expect(BROKER_TODAY).toBe("2026-10-27");
    expect(((toDays(BROKER_TODAY) + 4) % 7 + 7) % 7).toBe(2);
    expect(fromDays(toDays("2028-02-29"))).toBe("2028-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("no broker file reads a clock or unseeded randomness", () => {
    const dir = join(import.meta.dirname, "..", "src", "broker");
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
      const code = strip(readFileSync(join(dir, f), "utf8"));
      expect(/\bDate\b|Math\.random|\bprocess\.|node:/.test(code), f)
        .toBe(false);
      expect(code.split("\n").every((l) => l.length <= 80), f).toBe(true);
    }
  });
});

describe("broker data: reference", () => {
  it("six insurers, three TPAs, three networks, all marked Demo", () => {
    expect(book.insurers).toHaveLength(6);
    expect(book.insurers.filter((i) => i.model === "takaful")).toHaveLength(1);
    expect(book.tpas).toHaveLength(3);
    expect(book.networks.map((n) => n.tier)).toEqual(
      ["premier", "standard", "essential"]);
    for (const x of [...book.insurers, ...book.tpas, ...book.networks]) {
      expect(x.name).toContain("Demo");
    }
    const facilities = book.networks.flatMap((n) => n.facilities);
    expect(facilities).toHaveLength(18);
    expect(count(facilities, (f) => f.emirate)).toEqual(
      { Dubai: 7, "Abu Dhabi": 6, Sharjah: 5 });
    for (const f of facilities) expect(f.name).toContain("Demo");
  });

  it("commission rates by line are in basis points", () => {
    const najma = book.insurers.find((i) => i.id === "ins-najma")!;
    expect(najma.commissionBps).toEqual({ motor: 1200n,
      medical_individual: 650n, medical_group: 800n });
  });
});

describe("broker data: clients and vehicles", () => {
  it("120 clients: 15 companies, 105 people in 25 households", () => {
    expect(book.clients).toHaveLength(120);
    expect(count(book.clients, (c) => c.kind))
      .toEqual({ company: 15, individual: 105 });
    expect(count(book.clients, (c) => c.segment)).toEqual({ company: 15,
      household_head: 25, household_member: 55, individual: 25 });
    expect(book.households).toHaveLength(25);
    for (const c of book.clients.filter((x) => x.kind === "company")) {
      expect(c.name).toContain("Demo");
    }
  });

  it("Emirates IDs are fake (fail the check digit) and unique", () => {
    const ids = book.clients.map((c) => c.emiratesId).filter(Boolean);
    expect(ids).toHaveLength(105);
    expect(new Set(ids).size).toBe(105);
    for (const id of ids) {
      expect(id).toMatch(/^784\d{12}$/);
      expect(luhnOk(id!)).toBe(false);
    }
  });

  it("every client has three consent purposes on record", () => {
    expect(book.consents).toHaveLength(402);
    for (const c of book.clients) {
      const got = new Set(book.consents.filter((x) => x.clientId === c.id)
        .map((x) => x.purpose));
      expect(got.size).toBe(3);
    }
  });

  it("90 vehicles; fleets of 20 and 12", () => {
    expect(book.vehicles).toHaveLength(90);
    expect(book.fleets.map((f) => [f.id, f.vehicleIds.length]))
      .toEqual([["flt-harbour", 20], ["flt-dunes", 12]]);
    expect(new Set(book.vehicles.map((v) => v.plate)).size).toBe(90);
    expect(total(book.vehicles.map((v) => v.valueFils))).toBe(811400000n);
  });

  it("group medical: 294 members in six companies", () => {
    expect(book.members).toHaveLength(294);
    expect(count(book.members, (m) => m.companyId)).toEqual({
      "cli-001": 75, "cli-002": 66, "cli-003": 47, "cli-004": 42,
      "cli-005": 31, "cli-006": 33 });
    const moved = (k: string) =>
      book.members.filter((m) => m.movement === k);
    expect(moved("joiner")).toHaveLength(16);
    expect(moved("leaver")).toHaveLength(11);
  });
});

describe("broker data: policies", () => {
  it("counts by status and kind", () => {
    expect(book.policies).toHaveLength(117);
    expect(count(book.policies, (p) => p.status)).toEqual(
      { live: 59, "renewal-due": 23, lapsed: 8, cancelled: 5,
        renewed: 22 });
    expect(count(book.policies, (p) => p.kind)).toEqual({
      medical_group: 6, motor_comprehensive: 58, medical_individual: 21,
      medical_family: 20, motor_third_party: 12 });
  });

  it("premium, 5% VAT and total agree on every policy", () => {
    for (const p of book.policies) {
      expect(p.vatFils).toBe(mulDiv(p.premiumFils, 500n, 10000n, "HALF_UP"));
      expect(p.totalFils).toBe(p.premiumFils + p.vatFils);
      expect(diffDays(p.start, p.end) + 1).toBeGreaterThanOrEqual(365);
    }
    expect(total(book.policies.filter((p) => IN_FORCE.includes(p.status))
      .map((p) => p.premiumFils))).toBe(216635500n);
  });

  it("renewals: 45, 30 and 15 day buckets, lapsed policies", () => {
    const r = renewalsDue(book, 90);
    expect(r).toHaveLength(34);
    for (const d of [45, 30, 15]) {
      expect(r.filter((x) => x.daysLeft === d).length)
        .toBeGreaterThanOrEqual(4);
    }
    expect(renewalsDue(book, 45)).toHaveLength(23);
    expect(renewalsDue(book, 30)).toHaveLength(15);
    expect(renewalsDue(book, 15)).toHaveLength(7);
    expect(lapsedPolicies(book)).toHaveLength(8);
    for (const p of lapsedPolicies(book)) {
      expect(p.end < BROKER_TODAY).toBe(true);
    }
  });

  it("prior terms link both ways", () => {
    const prior = book.policies.filter((p) => p.status === "renewed");
    expect(prior).toHaveLength(22);
    for (const p of prior) {
      const cur = book.policies.find((x) => x.id === p.renewedByPolicyId)!;
      expect(cur.renewsPolicyId).toBe(p.id);
      expect(addDays(p.end, 1)).toBe(cur.start);
    }
  });

  it("endorsements: pro rata is premium x days left / term", () => {
    expect(count(book.endorsements, (e) => e.kind)).toEqual({
      addition: 16, deletion: 11, newborn: 2, vehicle_change: 3 });
    for (const e of book.endorsements) {
      expect(e.proRataFils).toBe(mulDiv(e.annualDeltaFils,
        BigInt(e.daysRemaining), BigInt(e.termDays), "HALF_UP"));
      if (e.kind === "deletion") expect(e.proRataFils < 0n).toBe(true);
    }
    expect(total(book.endorsements.map((e) => e.proRataFils))).toBe(940471n);
  });
});

describe("broker data: pipeline, claims, messages, documents", () => {
  it("42 opportunities across the six stages; quotes add up", () => {
    expect(count(book.opportunities, (o) => o.stage)).toEqual({
      lead_intake: 9, risk_assessment: 8, insurer_submission: 6,
      quote_comparison: 8, binding: 5, issued: 6 });
    expect(book.quotes).toHaveLength(22);
    for (const q of book.quotes) {
      expect(q.subtotalFils).toBe(
        q.options.find((o) => o.recommended)!.premiumFils + q.brokerFeeFils);
      expect(q.totalFils).toBe(q.subtotalFils + q.vatFils);
    }
    expect(total(book.quotes.map((q) => q.totalFils))).toBe(30401910n);
  });

  it("a quote shared and accepted in a WhatsApp chat", () => {
    const acc = book.messages.filter((m) => m.event === "quote_accepted"
      && m.channel === "whatsapp");
    expect(acc.length).toBeGreaterThan(0);
    const shared = book.messages.find((m) => m.quoteId === acc[0]!.quoteId
      && m.event === "quote_shared")!;
    expect(shared.channel).toBe("whatsapp");
    expect(shared.at < acc[0]!.at).toBe(true);
  });

  it("43 claims: motor, reimbursement and pre-authorisation", () => {
    expect(book.claims).toHaveLength(43);
    expect(count(book.claims, (c) => c.kind)).toEqual({
      motor: 25, medical_reimbursement: 10, pre_auth: 8 });
    for (const c of book.claims.filter((x) => x.kind !== "motor")) {
      expect(c.tpaId).toBeDefined();
    }
    expect(total(book.claims.map((c) => c.claimedFils))).toBe(120446000n);
  });

  it("605 messages; calls carry the recording-consent flag", () => {
    expect(book.messages).toHaveLength(605);
    expect(count(book.messages, (m) => m.channel)).toEqual(
      { whatsapp: 263, call: 150, sms: 52, email: 140 });
    for (const m of book.messages.filter((x) => x.channel === "call")) {
      expect(typeof m.recordingConsent).toBe("boolean");
      if (m.recorded) expect(m.recordingConsent).toBe(true);
    }
  });

  it("409 sample documents, metadata only", () => {
    expect(book.documents).toHaveLength(409);
    expect(book.documents.every((d) => d.sample)).toBe(true);
    expect(count(book.documents, (d) => d.kind)).toEqual({
      registration_card: 90, policy_schedule: 87, certificate: 87,
      emirates_id: 105, licence: 40 });
  });
});

describe("broker data: premiums and commissions", () => {
  it("127 invoices, instalments add up, past due by client", () => {
    expect(book.invoices).toHaveLength(127);
    expect(count(book.invoices, (i) => i.status)).toEqual({ paid: 101,
      invoiced: 9, "part-paid": 3, overdue: 6, "link-sent": 1,
      credited: 7 });
    for (const p of book.instalmentPlans) {
      const inv = book.invoices.find((i) => i.id === p.invoiceId)!;
      expect(total(p.instalments.map((x) => x.amountFils)))
        .toBe(inv.totalFils);
    }
    const pd = pastDueByClient(book);
    expect(pd).toHaveLength(6);
    expect(total(pd.map((x) => x.totalFils))).toBe(4560675n);
    expect(pd[0]!.clientId).toBe("cli-053");
  });

  it("October statements: totals and the planted mismatches", () => {
    expect(book.statements.map((s) =>
      [s.insurerId, s.lines.length, s.totalFils])).toEqual([
      ["ins-hayat", 11, 180282n], ["ins-mizan", 2, 24006n],
      ["ins-najma", 13, 81155n], ["ins-ofuq", 7, 104589n],
      ["ins-sadaf", 14, 706223n], ["ins-wahat", 7, 137013n]]);
    const all = reconcileAll(book).flatMap((r) => r.mismatches);
    expect(count(all, (m) => m.kind)).toEqual({ clawback: 1,
      missing_policy: 1, wrong_rate: 1, not_in_book: 1 });
    expect(reconcileStatement(book, "ins-wahat").mismatches).toEqual([]);
    for (const s of book.statements) {
      expect(s.totalFils).toBe(total(s.lines.map((l) => l.commissionFils)));
    }
    expect(book.expectedCommissions).toHaveLength(132);
    expect(total(book.expectedCommissions.map((x) => x.expectedFils)))
      .toBe(18321699n);
  });

  it("producer splits add up to the commission", () => {
    for (const x of book.expectedCommissions) {
      expect(total(x.splits.map((s) => s.fils))).toBe(x.expectedFils);
    }
  });
});

describe("broker data: selectors", () => {
  it("client profile of a company and of a household member", () => {
    const co = clientProfile(book, "cli-001")!;
    expect(co.company!.members).toHaveLength(75);
    expect(co.company!.fleetVehicles).toHaveLength(20);
    expect(co.policies.map((p) => p.id)).toContain("pol-gm-01");
    const kid = book.clients.find((c) => c.relation === "child")!;
    const p = clientProfile(book, kid.id)!;
    expect(p.household!.household.id).toBe(kid.householdId);
    expect(p.household!.dependants.length).toBeGreaterThan(0);
    expect(p.consents.marketing).toBeDefined();
    expect(clientProfile(book, "nobody")).toBeUndefined();
  });

  it("cross-sell: 14 need medical, 18 need motor", () => {
    const g = crossSellGaps(book);
    expect(count(g, (x) => x.gap)).toEqual(
      { needs_medical: 14, needs_motor: 18 });
  });

  it("book of business by line and insurer", () => {
    const b = bookOfBusiness(book);
    expect(b.totalPolicies).toBe(82);
    expect(b.totalPremiumFils).toBe(216635500n);
    expect(b.byLine.motor.policies).toBe(51);
    expect(b.byLine.medical.policies).toBe(31);
    expect(b.byLine.motor.premiumFils).toBe(18562400n);
    expect(b.byLine.medical.premiumFils).toBe(198073100n);
    expect(Object.keys(b.byInsurer).length).toBe(6);
  });
});

describe("broker data: shared state vocabulary", () => {
  const MOTOR = ["started", "submitted", "received", "sent-to-insurer",
    "registered", "surveyor-inspection", "repair-order-issued",
    "parts-ordered", "in-repair", "ready-for-collection",
    "documents-needed", "documents-complete", "packet-sent",
    "insurer-reviewing", "paid", "valuation", "checklist", "settled",
    "declined", "closed"];
  const MEDICAL = ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
    "accepted", "declined", "more-information-needed", "paid",
    "authorised", "closed"];

  it("claims, endorsements, commissions and renewals use the names", () => {
    for (const c of book.claims) {
      const ok = c.kind === "motor" ? MOTOR : MEDICAL;
      expect(ok, c.id).toContain(c.status);
      for (const h of c.history) expect(ok, c.id).toContain(h.status);
    }
    expect(count(book.endorsements, (e) => e.status)).toEqual({
      applied: 22, "sent-to-insurer": 3, invoiced: 3, credited: 2,
      confirmed: 2 });
    expect(count(book.expectedCommissions, (x) => x.status)).toEqual(
      { received: 78, mismatch: 3, matched: 51 });
    expect(count(book.renewals, (r) => r.state)).toEqual({
      "reminder-45": 6, "reminder-30": 5, "reminder-15": 4,
      "renewal-quoted": 4, accepted: 2, paid: 2, lapsed: 8 });
    expect(count(book.appInvites, (i) => i.state)).toEqual({
      "signed-in": 9, "account-ready": 3, opened: 6, sent: 6, expired: 3,
      "not-sent": 3 });
    expect(JSON.stringify(book, (_, v) => typeof v === "bigint"
      ? "n" : v)).not.toMatch(/approved|"part_paid"|"in_review"/);
  });
});

describe("broker data: motor claims", () => {
  const motor = book.claims.filter((c) => c.kind === "motor");

  it("25 claims over three routes with police, photos, documents", () => {
    expect(count(motor, (c) => c.motor!.route)).toEqual(
      { garage: 11, reimbursement: 8, "total-loss": 6 });
    for (const c of motor) {
      expect(c.motor!.police.plate).toBe(book.vehicles.find((v) =>
        v.id === c.motor!.vehicleId)!.plate);
      expect(["green", "red", "white"]).toContain(c.motor!.police.faultSlip);
      expect(c.motor!.photos.every((p) => PHOTO_ANGLES.includes(p.angle)))
        .toBe(true);
      const times = c.history.map((h) => h.at);
      expect([...times].sort()).toEqual(times);
      expect(times[times.length - 1]! <= "2026-10-27T10:00").toBe(true);
    }
    expect(motor.filter((c) => c.motor!.photos.length < 6)).toHaveLength(2);
    expect(motor.filter((c) => c.motor!.documents.some((d) => !d.present)))
      .toHaveLength(6);
  });

  it("terms per comprehensive policy; garages and targets per insurer", () => {
    expect(book.motorTerms).toHaveLength(50);
    expect(book.garages).toHaveLength(30);
    expect(book.garages.every((g) => g.name.includes("Demo"))).toBe(true);
    expect(CLAIM_SETTINGS).toHaveLength(5);
    expect(book.claimSettings).toEqual(CLAIM_SETTINGS);
  });

  it("total loss payout = value - depreciation - excess, in fils", () => {
    const tl = motor.filter((c) => c.motor!.payout);
    expect(tl).toHaveLength(3);
    for (const c of tl) {
      const p = c.motor!.payout!;
      expect(p.payoutFils).toBe(
        p.insuredValueFils - p.depreciationFils - p.excessFils);
    }
  });

  it("two claims are past their follow-up target on the demo clock", () => {
    expect(motorClaimsPastTarget(book.claims, book.claimSettings)
      .map((x) => [x.claimId, x.target, x.hoursOver])).toEqual([
      ["clm-009", "repair-order", 88], ["clm-010", "register", 22]]);
  });

  it("the inbox: matched replies by reference, three to file", () => {
    expect(book.insurerMessages).toHaveLength(42);
    expect(messagesToFile(book)).toHaveLength(3);
    for (const m of book.insurerMessages.filter((x) => x.claimId)) {
      const c = book.claims.find((x) => x.id === m.claimId)!;
      expect(m.reference).toBe(c.motor!.insurerReference);
    }
    expect(claimMessages(book, "clm-001").length).toBeGreaterThan(0);
  });
});
