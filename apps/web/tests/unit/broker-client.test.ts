import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import {
  CLIENT_BUTTONS, clientIdOf, clientPathDecision, clientPathOpen,
  type ClientViewer,
} from "../../src/broker-client/access";
import { inviteToken, passwordProblem } from "../../src/broker-client/invite";
import {
  clientOwns, clientScope, clientView, hasPaid,
} from "../../src/broker-client/scope";
import {
  BROKER_CLIENT_INITIAL, INVITE_DAYS, canSend, inviteByToken,
  reduceBrokerClient, stateToday,
} from "../../src/broker-client/state";
import {
  DEMO_CLIENT_ID, clientSeatOffered, clientViewerOf, isBrokerCompany,
} from "../../src/broker-client/viewer";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { parseSignedIn } from "../../src/demo/sign-in";
import { SECTIONS } from "../../src/demo/route";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor, barFor, mayOpen, roleAllows, routeOf }
  from "../../src/nav/registry";
import { seatOf, type Seat } from "../../src/nav/seats";
import { setTenantConfig } from "../../src/tenant/tenant";
import type { AreaRoute } from "../../src/nav/types";

/**
 * SECURITY: the client seat (W15a). A client sees only their own
 * household, and every broker, HR, pay and back-office route refuses
 * them. These tests read the rules (access.ts, scope.ts) and the one
 * route guard (nav/registry.ts) with no screen.
 */
const useTenant = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
beforeEach(() => useTenant("sahra"));
afterEach(() => setTenantConfig(null));

const book = buildBrokerBook();
const at = (section: string, ...rest: string[]): AreaRoute =>
  ({ section: section as AreaRoute["section"], rest });
const clientState = (id: string | null = DEMO_CLIENT_ID)
  : DemoState => ({ ...INITIAL, role: "employee", signedIn: true,
  clientId: id });
const clientSeat = (): Seat => seatOf(clientState());

describe("the demo client", () => {
  it("is a household head with motor and family medical cover", () => {
    const v = clientView(book, DEMO_CLIENT_ID);
    const kinds = v.policies.map((p) => p.kind);
    expect(kinds).toContain("motor_comprehensive");
    expect(kinds).toContain("medical_family");
  });

  it("has paid one premium (the invite can go) and owes another", () => {
    expect(hasPaid(book, DEMO_CLIENT_ID)).toBe(true);
    const v = clientView(book, DEMO_CLIENT_ID);
    expect(v.invoices.some((i) => i.status === "overdue")).toBe(true);
  });

  it("is a known client of the broker's book", () => {
    expect(clientSeatOffered(DEMO_CLIENT_ID)).toBe(true);
    expect(clientSeatOffered("cli-999")).toBe(false);
  });
});

describe("a client reads only their own household", () => {
  const mine = clientScope(book, DEMO_CLIENT_ID);
  const v = clientView(book, DEMO_CLIENT_ID);

  it("every record in the view belongs to the household", () => {
    for (const p of v.policies) expect(mine.personIds.has(p.clientId))
      .toBe(true);
    for (const c of v.claims) expect(mine.personIds.has(c.clientId))
      .toBe(true);
    for (const i of v.invoices) expect(mine.personIds.has(i.clientId))
      .toBe(true);
    for (const d of v.documents) expect(mine.personIds.has(d.clientId))
      .toBe(true);
    for (const m of v.messages) expect(mine.personIds.has(m.clientId))
      .toBe(true);
    for (const x of v.vehicles) expect(mine.personIds.has(x.ownerId))
      .toBe(true);
    for (const x of v.people) expect(mine.personIds.has(x.id)).toBe(true);
  });

  it("no other client's record is reachable by id", () => {
    const others = book.policies.filter((p) =>
      !mine.personIds.has(p.clientId));
    expect(others.length).toBeGreaterThan(50);
    for (const p of others) {
      expect(clientOwns(mine, "policy", p.id)).toBe(false);
    }
    for (const c of book.claims.filter((x) =>
      !mine.personIds.has(x.clientId))) {
      expect(clientOwns(mine, "claim", c.id)).toBe(false);
    }
    for (const i of book.invoices.filter((x) =>
      !mine.personIds.has(x.clientId))) {
      expect(clientOwns(mine, "invoice", i.id)).toBe(false);
    }
  });

  it("every household in the book sees only itself", () => {
    for (const h of book.households) {
      const hv = clientView(book, h.headId);
      const ids = new Set(hv.scope.personIds);
      expect(hv.policies.every((p) => ids.has(p.clientId))).toBe(true);
      expect(hv.messages.every((m) => ids.has(m.clientId))).toBe(true);
      // No two households share a policy.
      for (const o of book.households.filter((x) => x.id !== h.id)) {
        const ov = clientScope(book, o.headId);
        for (const id of hv.scope.policyIds) {
          expect(ov.policyIds.has(id)).toBe(false);
        }
      }
    }
  });

  it("an unknown client sees nothing", () => {
    const none = clientView(book, "cli-999");
    expect(none.policies).toEqual([]);
    expect(none.messages).toEqual([]);
    expect(none.invoices).toEqual([]);
  });

  it("the view has no field for commission, splits or staff pay", () => {
    const text = JSON.stringify(v, (_k, x) =>
      typeof x === "bigint" ? x.toString() : x);
    for (const word of ["expectedFils", "commissionFils", "splits",
      "rateBps", "commissionBps", "statement", "HOUSE", "followUps",
      "producer", "memberIds", "salary", "payslip", "leadSource"]) {
      expect(text).not.toContain(word);
    }
    const top = Object.keys(v).sort();
    expect(top).toEqual(["claims", "consents", "documents", "invoices",
      "messages", "paymentLinks", "payments", "people", "policies", "scope",
      "vehicles"]);
  });

  it("claims keep status and time, not staff notes or steps", () => {
    for (const c of v.claims) {
      for (const h of c.history) {
        expect(Object.keys(h).sort()).toEqual(["at", "status"]);
      }
    }
  });
});

describe("the client route map: deny by default", () => {
  const viewer = (): ClientViewer => clientViewerOf(clientState())!;

  it("opens the seven client pages", () => {
    for (const b of CLIENT_BUTTONS) {
      expect(clientPathOpen(viewer(), at("client", ...b.rest)))
        .toBe(true);
    }
  });

  it("opens the client's own records and refuses everyone else's", () => {
    const mine = clientScope(book, DEMO_CLIENT_ID);
    const own = [...mine.policyIds][0]!;
    expect(clientPathOpen(viewer(), at("client", "cover", own)))
      .toBe(true);
    expect(clientPathOpen(viewer(), at("client", "cover", own, "card")))
      .toBe(true);
    const other = book.policies.find((p) =>
      !mine.personIds.has(p.clientId))!;
    expect(clientPathDecision(viewer(), at("client", "cover", other.id)))
      .toEqual({ allowed: false, reason: "NOT_YOURS" });
    const claim = book.claims.find((c) => !mine.personIds.has(c.clientId))!;
    expect(clientPathOpen(viewer(), at("client", "claims", claim.id)))
      .toBe(false);
    const inv = book.invoices.find((c) => !mine.personIds.has(c.clientId))!;
    expect(clientPathOpen(viewer(), at("client", "payments", inv.id)))
      .toBe(false);
  });

  it("refuses records of kinds a client never opens", () => {
    for (const id of ["xc-0001", "stl-0001", "stm-001-2026-10", "opp-001",
      "end-001", "mem-001", "cli-001", "hh-001", "emp-001", "fu-001-1"]) {
      expect(clientPathOpen(viewer(), at("client", "cover", id)))
        .toBe(false);
    }
  });

  it("refuses unknown words, depth and unknown client pages", () => {
    const v = viewer();
    expect(clientPathOpen(v, at("client", "commissions"))).toBe(false);
    expect(clientPathOpen(v, at("client", "cover", "splits"))).toBe(false);
    expect(clientPathOpen(v, at("client", "__proto__"))).toBe(false);
    expect(clientPathOpen(v, at("client", "constructor"))).toBe(false);
    const own = [...clientScope(book, DEMO_CLIENT_ID).policyIds][0]!;
    expect(clientPathOpen(v, at("client", "cover", own, "card", "a", "b",
      "c"))).toBe(false);
  });

  it("refuses every section but its own, with or without a path", () => {
    const v = viewer();
    const sections = [...new Set([...SECTIONS, "broker", "broker-clients",
      "broker-commissions", "broker-premiums", "broker-quotes",
      "broker-insights", "broker-compliance", "broker-fleets",
      "broker-renewals", "broker-medical-claims", "broker-group-medical",
      "broker-motor-claims", "broker-access", "home", "pay", "people",
      "setup", "reports", "intel", "me", "item"])]
      .filter((s) => s !== "client");
    expect(sections.length).toBeGreaterThan(40);
    for (const s of sections) {
      expect(clientPathOpen(v, at(s)), s).toBe(false);
      expect(clientPathOpen(v, at(s, "x")), s).toBe(false);
      expect(clientPathOpen(v, at(s, ...["clients", "cli-016"])), s)
        .toBe(false);
    }
  });
});

describe("the one route guard refuses the client every staff page", () => {
  it("mayOpen refuses every live area's route", () => {
    const seat = clientSeat();
    expect(seat.client).toBeDefined();
    const c = { data: buildDemoData(), state: clientState() };
    let checked = 0;
    for (const a of ALL_AREAS) {
      if (a.status !== "live") continue;
      const r = routeOf(a, c);
      expect(mayOpen(seat, r), a.id).toBe(false);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(150);
  });

  it("mayOpen refuses every route section, bare or deep", () => {
    const seat = clientSeat();
    for (const s of SECTIONS) {
      if (s === "client") continue;
      expect(mayOpen(seat, at(s)), s).toBe(false);
      expect(mayOpen(seat, at(s, "a", "b")), s).toBe(false);
    }
  });

  it("opens no area, no bar word and no panel", () => {
    const seat = clientSeat();
    for (const a of ALL_AREAS) expect(roleAllows(a, seat), a.id)
      .toBe(false);
    expect(areasFor(seat)).toEqual([]);
    expect(barFor(seat).every((w) => w === "home")).toBe(true);
  });

  it("the client page opens through the same guard", () => {
    const seat = clientSeat();
    expect(mayOpen(seat, at("client"))).toBe(true);
    expect(mayOpen(seat, at("client", "payments"))).toBe(true);
  });

  it("a staff seat never gets the client's pages' rules", () => {
    const staff = seatOf({ ...INITIAL, role: "gm", signedIn: true });
    expect(staff.client).toBeUndefined();
  });

  it("the client's role never opens what the base role would", () => {
    // The seat is the least-privileged base role, and still refused
    // the employee's own pages (my payslip, my leave).
    const seat = clientSeat();
    expect(seat.role).toBe("employee");
    for (const mine of ["me", "time", "requests", "pay"]) {
      expect(mayOpen(seat, at(mine, "payslips"))).toBe(false);
    }
  });
});

describe("the client seat exists only for the broker", () => {
  it("is refused at sign-in for a bank, an insurer and an SME", () => {
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      useTenant(id);
      expect(isBrokerCompany(), id).toBe(false);
      expect(clientSeatOffered(DEMO_CLIENT_ID), id).toBe(false);
      expect(parseSignedIn(`client:${DEMO_CLIENT_ID}`, []), id).toBeNull();
    }
  });

  it("a client viewer outside the broker opens nothing", () => {
    useTenant("zarqan");
    const v = clientViewerOf(clientState())!;
    expect(v.broker).toBe(false);
    for (const b of CLIENT_BUTTONS) {
      expect(clientPathDecision(v, at("client", ...b.rest)))
        .toEqual({ allowed: false, reason: "NOT_BROKER" });
    }
  });

  it("reads the broker's stored sign-in word, only well formed", () => {
    expect(parseSignedIn(`client:${DEMO_CLIENT_ID}`, [])).toEqual({
      role: "employee", meId: null, clientId: DEMO_CLIENT_ID });
    expect(parseSignedIn("client:", [])).toBeNull();
    expect(parseSignedIn("client:cli-999", [])).toBeNull();
    expect(parseSignedIn("client:../../hr", [])).toBeNull();
    expect(clientIdOf("client:cli-053")).toBe("cli-053");
    expect(clientIdOf("client:emp-001")).toBeNull();
    expect(clientIdOf("hr")).toBeNull();
  });
});

describe("the app invite (BROKER-STATES names)", () => {
  const send = (s: DemoState, id: string, on = book.today,
    n = 1): DemoState => reduceBrokerClient(s, { type: "broker-invite-send",
    clientId: id, token: inviteToken(id, on, n), on, by: "gm" });

  it("the link is the same every time and carries no name", () => {
    const t = inviteToken(DEMO_CLIENT_ID, book.today);
    expect(t).toBe(inviteToken(DEMO_CLIENT_ID, book.today));
    expect(t).toMatch(/^inv_[0-9a-f]{32}$/);
    expect(t).not.toBe(inviteToken("cli-016", book.today));
    expect(inviteToken("cli-016", book.today, 2))
      .not.toBe(inviteToken("cli-016", book.today, 1));
  });

  it("goes sent, opened, account-ready, signed-in, and never back", () => {
    const id = "cli-016";
    let s = send({ ...INITIAL }, id);
    const token = inviteToken(id, book.today);
    expect(s.brokerInvites[id]?.state).toBe("sent");
    s = reduceBrokerClient(s, { type: "broker-invite-ready", token });
    s = reduceBrokerClient(s, { type: "broker-invite-open", token });
    expect(s.brokerInvites[id]?.state).toBe("account-ready");
    s = reduceBrokerClient(s, { type: "broker-invite-signed-in",
      clientId: id });
    expect(s.brokerInvites[id]?.state).toBe("signed-in");
    expect(inviteByToken(s, token)?.clientId).toBe(id);
  });

  it("a sign-in with no invite changes nothing", () => {
    const s0 = { ...INITIAL, ...BROKER_CLIENT_INITIAL };
    expect(reduceBrokerClient(s0, { type: "broker-invite-signed-in",
      clientId: DEMO_CLIENT_ID })).toBe(s0);
    expect(reduceBrokerClient(s0, { type: "broker-invite-open",
      token: "inv_" + "a".repeat(32) })).toBe(s0);
  });

  it("a second send is ignored while the invite is open", () => {
    const once = send({ ...INITIAL }, "cli-016");
    expect(send(once, "cli-016", book.today, 2)).toBe(once);
  });

  it("an invite expires after its days, and then may be sent again", () => {
    const id = "cli-016";
    const once = send({ ...INITIAL }, id);
    const inv = once.brokerInvites[id]!;
    expect(stateToday(inv, book.today)).toBe("sent");
    const late = "2026-11-30";
    expect(INVITE_DAYS).toBe(14);
    expect(stateToday(inv, late)).toBe("expired");
    expect(canSend("not-sent", inv, late)).toBe(true);
    expect(canSend("not-sent", inv, book.today)).toBe(false);
    const again = send(once, id, late, 2);
    expect(again.brokerInvites[id]?.sends).toBe(2);
    expect(again.brokerInvites[id]?.state).toBe("sent");
    // An account already made never expires.
    const done = reduceBrokerClient(once, { type: "broker-invite-ready",
      token: inviteToken(id, book.today) });
    expect(stateToday(done.brokerInvites[id]!, late)).toBe("account-ready");
  });

  it("the data set seeds every step, and the demo client has signed in", () => {
    const by = new Map(book.appInvites.map((i) => [i.clientId, i.state]));
    expect(by.get(DEMO_CLIENT_ID)).toBe("signed-in");
    expect(new Set(by.values())).toEqual(new Set(["not-sent", "sent",
      "opened", "account-ready", "signed-in", "expired"]));
    expect(canSend(by.get("cli-016")!, undefined, book.today)).toBe(true);
    expect(canSend(by.get(DEMO_CLIENT_ID)!, undefined, book.today))
      .toBe(false);
  });

  it("the password rules say what is wrong", () => {
    expect(passwordProblem("short", "short")).toBe("short");
    expect(passwordProblem("longenough", "different1")).toBe("different");
    expect(passwordProblem("longenough", "longenough")).toBeNull();
  });
});
