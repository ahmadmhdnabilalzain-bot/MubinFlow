import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { crmStart } from "../../src/crm/start";
import { oppPortOfPipeline } from "../../src/crm/opp-port";
import { world } from "../../src/crm/world";
import { setOppPort } from "../../src/kernel/opp-port";
import type { DemoState } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ownerOf, snippetOf } from "../../src/broker-comms/inbound";
import {
  BROKER_COMMS_INITIAL, reduceBrokerComms, type BrokerCommsAction,
} from "../../src/broker-comms/state";
import { storedThread } from "../../src/broker-comms/thread";
import {
  allRows, latestByClient, threadOf,
} from "../../src/broker-comms/timeline";
import { brokerCommsAudit } from "../../src/broker-comms/audit";
import kernelExpect from "../../src/broker-comms/kernel.expect";

/**
 * A message a client or company contact writes in the app (FX12, N1):
 * it joins the record staff read, makes a task for the account handler
 * and comes back to the client's thread with the handler's reply.
 */
const AT = "2026-10-27T12:00";
const BODY = "Please confirm the new van for the fleet. Demo.";
const base = (): DemoState => ({ role: "employee", seatGrants: [],
  readOnly: false, clientId: null, crm: crmStart(),
  ...BROKER_COMMS_INITIAL }) as unknown as DemoState;
const receive = (over: Partial<Extract<BrokerCommsAction,
  { type: "broker-comms-receive" }>> = {}): BrokerCommsAction =>
  ({ type: "broker-comms-receive", clientId: "cli-001",
    from: "Noura Al Ketbi", body: BODY, at: AT, ...over });

beforeEach(() => {
  setOppPort(oppPortOfPipeline);
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => {
  setTenantConfig(null);
  setOppPort(null);
});

describe("a company message reaches staff", () => {
  it("is kept as an inbound line on the client's timeline", () => {
    const s = reduceBrokerComms(base(), receive() as never);
    const rows = threadOf(allRows([], s.brokerSent), "cli-001");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ direction: "in", summary: BODY,
      who: "Noura Al Ketbi", simulated: true });
  });

  it("puts the client on the staff Messages list", () => {
    const s = reduceBrokerComms(base(), receive() as never);
    const latest = latestByClient(allRows([], s.brokerSent));
    expect(latest.get("cli-001")?.last.direction).toBe("in");
    expect(latest.get("cli-001")?.count).toBe(1);
  });

  it("makes one task for the account handler, due the next day", () => {
    const s = reduceBrokerComms(base(), receive() as never);
    const owner = ownerOf(s, "cli-001");
    const tasks = world(s.crm).activities.filter((a) =>
      a.subject.startsWith("Reply to Noura Al Ketbi"));
    expect(tasks).toHaveLength(1);
    expect(tasks[0]!.owner).toBe(owner);
    expect(tasks[0]!.doneOn).toBeNull();
    expect(tasks[0]!.due).toBe("2026-10-28");
  });

  it("keeps every message and makes a task for each", () => {
    let s = reduceBrokerComms(base(), receive() as never);
    s = reduceBrokerComms(s, receive({ body: "And the plate?" }) as never);
    expect(s.brokerSent.map((m) => m.id)).toEqual(["bc-0001", "bc-0002"]);
    expect(world(s.crm).activities.filter((a) =>
      a.subject.startsWith("Reply to"))).toHaveLength(2);
  });

  it("ignores an empty message", () => {
    const s = base();
    expect(reduceBrokerComms(s, receive({ body: "  " }) as never)).toBe(s);
  });

  it("names the audit line without the words or the client", () => {
    const line = brokerCommsAudit(receive(), { who: "Noura", make: (
      code: string, _a: string, ref: { id: string }, text: string) =>
      ({ code, ref, text }) } as never) as unknown as { text: string };
    expect(line.text).not.toContain(BODY);
    expect(kernelExpect.reducers).toContain("broker-comms-receive");
  });
});

describe("the client's own thread", () => {
  it("shows what the client wrote and the handler's reply", () => {
    let s = reduceBrokerComms(base(), receive() as never);
    s = reduceBrokerComms(s, { type: "broker-comms-send", message: {
      clientId: "cli-001", channel: "whatsapp", at: "2026-10-27T13:00",
      by: "manager", template: "free", body: "Done. Demo.",
      consent: false, recorded: false } });
    const t = storedThread(s.brokerSent, "cli-001");
    expect(t.map((m) => [m.direction, m.app, m.body])).toEqual([
      ["in", true, BODY], ["out", false, "Done. Demo."]]);
    expect(storedThread(s.brokerSent, "cli-002")).toEqual([]);
  });

  it("leaves a logged call out of the thread", () => {
    const s = reduceBrokerComms(base(), { type: "broker-comms-send",
      message: { clientId: "cli-001", channel: "call", at: AT,
        by: "manager", template: "free", body: "Called.",
        consent: false, recorded: false } });
    expect(storedThread(s.brokerSent, "cli-001")).toEqual([]);
  });
});

describe("the task title", () => {
  it("keeps a short message whole and cuts a long one", () => {
    expect(snippetOf("  a   b  ")).toBe("a b");
    expect(snippetOf("x".repeat(200))).toHaveLength(80);
  });
});
