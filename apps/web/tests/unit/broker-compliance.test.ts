import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { describe, expect, it } from "vitest";
import type { AuditAddition } from "../../src/demo/audit-state";
import { AREAS } from "../../src/broker-compliance/areas";
import { brokerConsentAudit } from "../../src/broker-compliance/audit";
import {
  ACTIVITY_LIMIT, activityRows, allNotes, clientLabel,
} from "../../src/broker-compliance/rows";
import {
  consentFor, docFlag, docCounts, EXPIRY_WINDOW_DAYS, MODULE_ID,
  newestFirst, PAGE_ROLES, secondStepOn, type ConsentNote,
} from "../../src/broker-compliance/model";
import {
  BROKER_CONSENT_INITIAL, reduceBrokerConsent,
} from "../../src/broker-compliance/state";
import { answerTime } from "../../src/broker-compliance/data";
import * as WORDS from "../../src/broker-compliance/words";
import mod from "../../src/broker-compliance/module";
import { INITIAL } from "../../src/demo/state";
import { enabled } from "../../src/tenant/modules";
import { setTenantConfig } from "../../src/tenant/tenant";

const BOOK = buildBrokerBook();
const note = (over: Partial<ConsentNote>): ConsentNote => ({
  id: "n", clientId: "c1", purpose: "marketing", granted: true,
  at: "2026-10-01T09:00", channel: "email", who: "PR-01", ...over,
});

describe("consent in force", () => {
  it("is 'none' when nothing is on file", () => {
    const st = consentFor([], "c1");
    expect(st.map((x) => x.status)).toEqual(["none", "none", "none"]);
  });

  it("the latest answer per purpose wins; a withdrawal is kept", () => {
    const st = consentFor([
      note({ at: "2026-10-01T09:00", granted: true }),
      note({ at: "2026-10-05T09:00", granted: false, channel: "sms" }),
      note({ purpose: "call_recording", at: "2026-09-01T09:00" }),
    ], "c1");
    const m = st.find((x) => x.purpose === "marketing")!;
    expect(m.status).toBe("withdrawn");
    expect(m.at).toBe("2026-10-05T09:00");
    expect(m.channel).toBe("sms");
    expect(st.find((x) => x.purpose === "call_recording")!.status)
      .toBe("given");
    expect(st.find((x) => x.purpose === "data_sharing")!.status)
      .toBe("none");
  });

  it("on a tie of time, the answer recorded later in the list wins", () => {
    const st = consentFor([
      note({ at: "2026-10-02T09:00", granted: true }),
      note({ at: "2026-10-02T09:00", granted: false }),
    ], "c1");
    expect(st[0]!.status).toBe("withdrawn");
  });

  it("ignores other clients", () => {
    const st = consentFor([note({ clientId: "c2" })], "c1");
    expect(st[0]!.status).toBe("none");
  });

  it("the data set's answers and the session's answers both count", () => {
    const all = allNotes(BOOK, [note({ id: "bc-1", clientId: BOOK.clients[0]!
      .id, at: "2026-10-27T09:01", granted: false })]);
    expect(all.length).toBe(BOOK.consents.length + 1);
  });
});

describe("documents against the demo's date", () => {
  const doc = (expiresOn?: string) => ({ ...BOOK.documents[0]!,
    expiresOn }) as typeof BOOK.documents[0];
  const today = "2026-10-27";
  it("flags expired, expiring within the window, valid and undated", () => {
    expect(docFlag(doc("2026-10-26"), today)).toBe("expired");
    expect(docFlag(doc("2026-10-27"), today)).toBe("expiring");
    expect(docFlag(doc(addDaysIso(today, EXPIRY_WINDOW_DAYS)), today))
      .toBe("expiring");
    expect(docFlag(doc(addDaysIso(today, EXPIRY_WINDOW_DAYS + 1)), today))
      .toBe("ok");
    expect(docFlag(doc(undefined), today)).toBe("none");
  });

  it("counts every document on file", () => {
    const c = docCounts(BOOK.documents, today);
    expect(c.total).toBe(BOOK.documents.length);
    expect(c.expired + c.expiring).toBeLessThanOrEqual(c.total);
  });
});

function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

describe("the second step at sign-in, as this page shows it", () => {
  it("is on for the broker's principal, sales manager and producer", () => {
    expect(secondStepOn("broker", "gm")).toBe(true);
    expect(secondStepOn("broker", "manager")).toBe(true);
    expect(secondStepOn("broker", "employee")).toBe(true);
  });

  it("is off for HR and IT in the broker", () => {
    expect(secondStepOn("broker", "hr")).toBe(false);
    expect(secondStepOn("broker", "it")).toBe(false);
  });

  it("is never on for the bank, the insurer or the sme", () => {
    for (const sector of ["bank", "insurer", "sme"]) {
      for (const r of ["gm", "manager", "employee", "hr", "it"] as const) {
        expect(secondStepOn(sector, r)).toBe(false);
      }
    }
  });
});

describe("the activity log", () => {
  it("lists consent answers, documents and only broker audit lines", () => {
    const audits: AuditAddition[] = [
      { action: "broker.consent-recorded", area: "people", actorId: "x",
        on: "2026-10-27", subject: { kind: "broker-consent", id: "c1",
          label: "Client consent" }, summary: "A broker line." },
      { action: "access.api-key-revoked", area: "access", actorId: "x",
        on: "2026-10-27", subject: { kind: "api-key", id: "k", label: "k" },
        summary: "Not a broker line." },
    ];
    const rows = activityRows(BOOK, [], audits);
    expect(rows.filter((r) => r.kind === "audit").map((r) => r.what))
      .toEqual(["A broker line."]);
    expect(rows.some((r) => r.kind === "document")).toBe(true);
    expect(rows.length).toBeLessThanOrEqual(ACTIVITY_LIMIT);
  });

  it("puts the newest first, keeping the order of equal times", () => {
    const row = (id: string, at: string) => ({ id, at, clientId: null,
      kind: "audit" as const, what: "", who: "" });
    expect(newestFirst([row("a", "2026-10-01"), row("b", "2026-10-03"),
      row("c", "2026-10-03")]).map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  it("names a client by name, or a dash when none", () => {
    expect(clientLabel(BOOK, null)).toBe("-");
    expect(clientLabel(BOOK, BOOK.clients[0]!.id))
      .toBe(BOOK.clients[0]!.name);
  });
});

describe("the consent store and its audit line", () => {
  it("appends, never edits, and numbers each line", () => {
    const s0 = { ...INITIAL, ...BROKER_CONSENT_INITIAL };
    const act = { type: "broker-consent-record" as const,
      clientId: "c1", purpose: "marketing" as const, granted: false,
      channel: "sms" as const, at: "2026-10-27T09:01", who: "gm" as const };
    const s1 = reduceBrokerConsent(s0, act);
    const s2 = reduceBrokerConsent(s1, act);
    expect(s0.brokerConsentAdded).toHaveLength(0);
    expect(s2.brokerConsentAdded.map((x) => x.id)).toEqual(["bc-1", "bc-2"]);
    expect(s2.brokerConsentAdded[0]!.granted).toBe(false);
  });

  it("writes a broker-prefixed audit line with no client name", () => {
    const c = { s: INITIAL, d: {} as never, who: "Principal broker",
      make: (action: string, area: AuditAddition["area"],
        subject: AuditAddition["subject"], summary: string) =>
        ({ action, area, actorId: "gm", on: "2026-10-27", subject,
          summary }) as AuditAddition };
    const line = brokerConsentAudit({ type: "broker-consent-record",
      clientId: "c1", purpose: "call_recording", granted: true,
      channel: "whatsapp", at: "2026-10-27T09:01", who: "gm" }, c);
    expect(line.action).toBe("broker.consent-recorded");
    expect(line.subject.kind.startsWith("broker-")).toBe(true);
    expect(line.summary).toContain("call recording");
    expect(line.summary).toContain("WhatsApp");
    expect(line.summary).not.toContain(BOOK.clients[0]!.name);
  });

  it("gives each new answer a later time than the one before", () => {
    expect(answerTime("2026-10-27", 0)).toBe("2026-10-27T09:01");
    expect(answerTime("2026-10-27", 1)).toBe("2026-10-27T09:02");
    expect(answerTime("2026-10-27", 99999)).toBe("2026-10-27T23:59");
  });
});

describe("who sees the page, and where it is on", () => {
  it("the page is for the principal broker and the sales manager only", () => {
    expect(PAGE_ROLES).toEqual(["gm", "manager"]);
    const area = AREAS[0]!;
    expect(area.roles).toEqual(["gm", "manager"]);
    for (const r of ["hr", "it", "employee"] as const) {
      expect(area.roles!.includes(r)).toBe(false);
    }
  });

  it("the module is for the broker sector only", async () => {
    expect(mod.id).toBe(MODULE_ID);
    expect(mod.sectors).toEqual(["broker"]);
    // The one "broker" section belongs to broker-shell (the registry
    // allows one owner); this module adds its page under it.
    expect("sections" in mod).toBe(false);
    // Loaded here, after the registry, so the page glob finds it whole.
    const { default: pages } =
      await import("../../src/broker-compliance/pages");
    expect(Object.keys(pages)).toEqual(["compliance"]);
  });

  it("is on for the broker company and off for the bank and others", () => {
    const config = (id: string): TenantConfig => {
      const r = resolvePack(PACKS[id]!);
      if (!r.ok) throw new Error(JSON.stringify(r.problems));
      return r.config;
    };
    try {
      setTenantConfig(config("sahra"));
      expect(enabled(MODULE_ID)).toBe(true);
      for (const id of ["zarqan", "najma", "elnilein"]) {
        setTenantConfig(config(id));
        expect(enabled(MODULE_ID)).toBe(false);
      }
    } finally {
      setTenantConfig(null);
    }
  });
});

describe("words", () => {
  const text = Object.values(WORDS).flatMap((v) => typeof v === "string"
    ? [v] : Object.values(v as Record<string, unknown>).flatMap((x) =>
      typeof x === "string" ? [x] : Object.values(x as object)
        .filter((y): y is string => typeof y === "string")));
  it("never says approved, nor claims compliance", () => {
    for (const w of text) {
      expect(w.toLowerCase()).not.toContain("approved");
      expect(w.toLowerCase()).not.toMatch(/\bcompliant\b|certified/);
    }
  });

  it("is English only (Arabic is parked for the broker edition)", () => {
    for (const w of text) expect(w).not.toMatch(/[؀-ۿ]/);
  });
});
