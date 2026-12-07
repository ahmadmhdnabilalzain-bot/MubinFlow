import {
  enabled, PACKS, resolvePack, type TenantConfig,
} from "@payroll/tenant";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { BROKER_TODAY } from "@payroll/demo-data/broker/types";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import { AREAS } from "../../src/broker-comms/areas";
import { brokerCommsAudit } from "../../src/broker-comms/audit";
import {
  BROKER_COMMS_INITIAL, reduceBrokerComms, type SentMessage,
} from "../../src/broker-comms/state";
import {
  allRows, latestByClient, recordingConsentOf, rowFromSent, threadOf,
} from "../../src/broker-comms/timeline";
import {
  placeholders, renderTemplate, TEMPLATE_IDS, TEMPLATES, templateById,
} from "../../src/broker-comms/templates";
import { templateVars, contactName } from "../../src/broker-comms/vars";
import { EN } from "../../src/broker-comms/words";
import brokerCommsModule from "../../src/broker-comms/module";
import kernelExpect from "../../src/broker-comms/kernel.expect";

/**
 * Broker client communications (W5): the timeline, the templates, the
 * send record and the audit line are pure and checked here; the sector
 * gate keeps the module off for every company but the broker.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

const book = buildBrokerBook();

const sent = (over: Partial<SentMessage>): SentMessage => ({
  id: "bc-0001", clientId: "cl-x", channel: "whatsapp",
  at: `${BROKER_TODAY}T09:00`, by: "employee", template: "free",
  body: "Hello.", consent: false, recorded: false, ...over,
});

describe("templates", () => {
  it("every placeholder a template uses is one its values name", () => {
    const vars = templateVars(book, book.clients[0]!);
    for (const t of TEMPLATES) {
      for (const k of placeholders(t.text)) {
        expect([t.id, k in vars]).toEqual([t.id, true]);
      }
    }
  });

  it("fills every placeholder and names any it cannot fill", () => {
    const t = templateById("renewal-reminder");
    const ok = renderTemplate(t.text, { client: "Amira Demo",
      line: "motor", policyNo: "P-1", endDate: "2026-11-30",
      daysLeft: "34", handler: "Your account handler" });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.text).not.toContain("{");
    const gap = renderTemplate(t.text, { client: "Amira Demo" });
    expect(gap.ok).toBe(false);
    if (!gap.ok) expect(gap.missing).toContain("policyNo");
  });

  it("a blank value counts as missing, never as text", () => {
    const r = renderTemplate("Hi {client}.", { client: "   " });
    expect(r).toEqual({ ok: false, missing: ["client"] });
  });

  it("each template has an id from the fixed list and no approval word",
    () => {
      expect(TEMPLATES.map((t) => t.id)).toEqual([...TEMPLATE_IDS]);
      for (const t of TEMPLATES) {
        expect(`${t.name} ${t.use} ${t.text}`.toLowerCase())
          .not.toContain("approv");
      }
    });
});

describe("client values for a template", () => {
  it("come from the client's record and the live policy", () => {
    const c = book.clients.find((x) => book.policies.some((p) =>
      p.clientId === x.id && p.status === "live"))!;
    const v = templateVars(book, c);
    const live = book.policies.find((p) => p.clientId === c.id
      && p.status === "live")!;
    expect(v["policyNo"]).toBe(live.policyNo);
    expect(v["endDate"]).toBe(live.end);
    expect(v["client"]).toBe(contactName(c));
    expect(Number(v["daysLeft"])).toBeGreaterThanOrEqual(0);
  });

  it("a company is addressed through its contact person", () => {
    const co = book.clients.find((c) => c.kind === "company"
      && c.contactPerson !== undefined)!;
    expect(contactName(co)).toBe(co.contactPerson!.name);
  });
});

describe("the timeline", () => {
  it("merges the data set's rows with what was sent, oldest first", () => {
    const rows = allRows(book.messages, [sent({ clientId: "cl-z",
      at: "2030-01-01T10:00" })]);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1]!.at <= rows[i]!.at).toBe(true);
    }
    expect(rows.some((r) => r.simulated && r.clientId === "cl-z"))
      .toBe(true);
  });

  it("a client's thread holds only that client's rows", () => {
    const rows = allRows(book.messages, []);
    const id = book.clients[3]!.id;
    const thread = threadOf(rows, id);
    expect(thread.length).toBeGreaterThan(0);
    expect(thread.every((r) => r.clientId === id)).toBe(true);
  });

  it("a call without consent is never marked recorded", () => {
    for (const m of book.messages) {
      if (m.channel !== "call") continue;
      if (m.recorded === true) expect(m.recordingConsent).toBe(true);
    }
  });

  it("the latest row and count per client match the thread", () => {
    const rows = allRows(book.messages, []);
    const latest = latestByClient(rows);
    const id = book.clients[0]!.id;
    const thread = threadOf(rows, id);
    expect(latest.get(id)?.count).toBe(thread.length);
    expect(latest.get(id)?.last.id).toBe(thread[thread.length - 1]!.id);
  });

  it("a sent row is simulated, outbound, and says what it was", () => {
    const r = rowFromSent(sent({ channel: "call", consent: true,
      recorded: true, body: "Call note." }));
    expect(r).toMatchObject({ simulated: true, direction: "out",
      consent: true, recorded: true, kind: "sent", summary: "Call note." });
  });
});

describe("recording consent", () => {
  it("the newest answer is the one in force", () => {
    const at = (day: string, granted: boolean) => ({
      id: day, clientId: "cl-1", purpose: "call_recording" as const,
      granted, at: `${day}T10:00`, channel: "call" as const,
      recordedBy: "PR-01" as const,
    });
    const got = recordingConsentOf([at("2026-01-02", false),
      at("2026-03-02", true), at("2026-02-02", false)], "cl-1");
    expect(got).toEqual({ granted: true, at: "2026-03-02T10:00" });
    expect(recordingConsentOf([], "cl-1")).toBeNull();
  });
});

describe("the send record", () => {
  it("appends with the next id and keeps the earlier ones", () => {
    const base: DemoState = { ...INITIAL, ...BROKER_COMMS_INITIAL };
    const msg = { clientId: "cl-1", channel: "sms" as const,
      at: `${BROKER_TODAY}T09:00`, by: "gm" as const,
      template: "claim-update" as const, body: "Update.", consent: false,
      recorded: false };
    const one = reduceBrokerComms(base, { type: "broker-comms-send",
      message: msg });
    const two = reduceBrokerComms(one, { type: "broker-comms-send",
      message: { ...msg, body: "Second." } });
    expect(two.brokerSent.map((m) => m.id)).toEqual(["bc-0001", "bc-0002"]);
    expect(two.brokerSent[0]!.body).toBe("Update.");
    expect(base.brokerSent).toEqual([]);
  });

  it("the audit line names the channel and never the text or client", () => {
    const line = brokerCommsAudit({ type: "broker-comms-send",
      message: { clientId: "cl-1", channel: "whatsapp",
        at: `${BROKER_TODAY}T09:00`, by: "gm", template: "free",
        body: "Secret wording for Amira.", consent: false,
        recorded: false } },
    { s: INITIAL, d: {} as never, who: "Principal broker",
      make: (action, area, subject, summary) => ({ action, area,
        actorId: "gm", on: BROKER_TODAY, subject, summary }) });
    expect(line.summary).toContain("WhatsApp");
    expect(line.summary).toContain("Simulated");
    expect(line.summary).not.toContain("Secret");
    expect(line.summary).not.toContain("Amira");
    expect(line.action).toBe("people.broker-message-sent");
  });
});

describe("the module and its places", () => {
  it("is on for the broker sector and off for the others", () => {
    const manifest = brokerCommsModule;
    expect(manifest.sectors).toEqual(["broker"]);
    expect(enabled(config("sahra"), manifest.id, [manifest])).toBe(true);
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      expect([id, enabled(config(id), manifest.id, [manifest])])
        .toEqual([id, false]);
    }
    setTenantConfig(null);
  });

  it("its areas are for the broker's sales and account seats only",
    () => {
      for (const a of AREAS) {
        expect(a.roles).toEqual(["gm", "manager", "employee"]);
        expect(a.module).toBe("broker-comms");
      }
    });

  it("registers exactly what its kernel expectation names", () => {
    expect(kernelExpect.areas).toEqual(AREAS.map((a) => a.id));
    expect(kernelExpect.stateKeys).toEqual(["brokerSent"]);
  });
});

describe("the words", () => {
  it("say Demo where a channel is simulated and never 'approved'", () => {
    expect(EN.demo).toContain("Demo: messages are simulated");
    for (const v of Object.values(EN)) {
      expect(v.toLowerCase()).not.toContain("approv");
    }
  });
});
