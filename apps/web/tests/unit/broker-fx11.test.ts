import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { clientPathDecision, CLIENT_OFF_NAV }
  from "../../src/broker-client/access";
import { clientScope } from "../../src/broker-client/scope";
import { ctxOf } from "../../src/broker-assist/ctx";
import { reply } from "../../src/broker-assist/engine";
import { buyActions } from "../../src/broker-funnel/health/actions";
import { HEALTH_INITIAL, reduceHealth }
  from "../../src/broker-funnel/health/state";
import { crmStart } from "../../src/crm/start";
import { reduceCrm } from "../../src/crm/state";
import type { Answers } from "../../src/broker-funnel/health/model";
import { QUESTIONS } from "../../src/broker-funnel/health/declaration";
import { TODAY } from "../../src/broker-funnel/health/source";
import { ACTIONS, NEW_QUOTE }
  from "../../src/broker-portal/pages/quickWords";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { parseHash } from "../../src/demo/route";

/**
 * FX11: the three AW15 findings. 1: the Home tile "Get a new quote"
 * opens a page the client may open. 3: an online health buyer gets the
 * same assistant as any client (2, the sign-out exit, is in
 * start-screen.test.ts and e2e/broker-fx11.spec.ts).
 */
const book = buildBrokerBook();
const noYes: Answers = Object.fromEntries(QUESTIONS.map((q) =>
  [q.id, "no"]));
/** An online health purchase, made through the real actions (the CRM
 * placement is what issues the policy), then signed in as the buyer. */
const boughtOnline = (): DemoState => {
  const host = { role: "gm", seatGrants: [], readOnly: false,
    clientId: null, crm: crmStart(), ...HEALTH_INITIAL } as unknown as
    DemoState;
  const acts = buyActions({ planId: "onl-najma-essential",
    answers: noYes, method: "card", campaignId: null, on: TODAY,
    applicant: { people: [{ id: "p1", relation: "self", name: "Omar Demo",
      dob: "1986-03-12", gender: "male" }], nationality: "arab",
    emirate: "dubai", salary: "middle", contact: { name: "Omar Demo",
      email: "omar@example.test", phone: "+971 50 555 0188" } } }, 1)!;
  const step = (x: DemoState, a: unknown): DemoState =>
    (a as { type: string }).type.startsWith("broker-health")
      ? reduceCrm(x as never, a as never) as unknown as DemoState
      : reduceHealth(x, a as never);
  const done = acts.reduce<DemoState>(step, host);
  return { ...INITIAL, signedIn: true, clientId: "cli-ol-0001",
    bfHealth: done.bfHealth, crm: done.crm } as DemoState;
};

describe("finding 1: Get a new quote", () => {
  it("opens a client page, not a refusal", () => {
    const tile = ACTIONS.find((a) => a.id === "quote")!;
    expect(tile.href).toBe(NEW_QUOTE);
    expect(parseHash(NEW_QUOTE).unknown).not.toBe(true);
    const v = { scope: clientScope(book, "cli-053")!, broker: true };
    const d = clientPathDecision(v, { section: "client",
      rest: ["get-quote"] });
    expect(d.allowed).toBe(true);
    expect(CLIENT_OFF_NAV.some((x) => x.rest[0] === "get-quote")).toBe(true);
  });
  it("says what it opens: motor, health or home", () => {
    const tile = ACTIONS.find((a) => a.id === "quote")!;
    expect(tile.line).toMatch(/motor, health or home/i);
    expect(tile.line).not.toMatch(/another car or person/);
  });
  it("does not open a deeper word of its own", () => {
    const v = { scope: clientScope(book, "cli-053")!, broker: true };
    expect(clientPathDecision(v, { section: "client",
      rest: ["get-quote", "zzz"] }).allowed).toBe(false);
  });
});

describe("finding 3: the assistant for an online health buyer", () => {
  it("builds a context for the buyer from their own sale", () => {
    const ctx = ctxOf(boughtOnline(), book);
    expect(ctx).not.toBeNull();
    expect(ctx!.viewer).toEqual({ kind: "individual",
      clientId: "cli-ol-0001" });
    expect(ctx!.scope?.policies.map((p) => p.end)).toEqual(["2027-10-26"]);
  });
  it("answers from their own records only, never another client's", () => {
    const ctx = ctxOf(boughtOnline(), book)!;
    const r = reply("who is covered on my policy", ctx, undefined);
    const text = r.lines.map((l) => l.t === "text" ? l.text : l.label)
      .join(" ");
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toMatch(/Barakat|Aziz|Farouk/);
  });
  it("still gives no chat to nobody signed in", () => {
    expect(ctxOf({ ...INITIAL, signedIn: false } as DemoState, book))
      .toBeNull();
  });
});
