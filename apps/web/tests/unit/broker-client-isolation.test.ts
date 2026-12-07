import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { clientPathDecision } from "../../src/broker-client/access";
import { clientScope, clientView } from "../../src/broker-client/scope";
import { clientSeatOffered, clientSignInHeads }
  from "../../src/broker-client/viewer";
import { inviteFor } from "../../src/broker-client/state";
import { portalScope } from "../../src/broker-portal/scope";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * SECURITY (S1): the client seat's isolation, swept over EVERY
 * household head of the data set, not one demo client. A client reads
 * their own household's records and nothing of another household or
 * of the broker (staff, commission, notes, follow-ups).
 */
const useTenant = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
beforeEach(() => useTenant("sahra"));
afterEach(() => setTenantConfig(null));

const book = buildBrokerBook();
const heads = clientSignInHeads();
const json = (x: unknown): string => JSON.stringify(x,
  (_k, v: unknown) => typeof v === "bigint" ? v.toString() : v);

/** Words that are the broker's, never the client's. */
const BROKER_KEYS = ["commission", "followUps", "producer", "splits",
  "expectedFils", "receivedFils", "recordedBy", "uploadedBy",
  "leadSource", "memberIds", "statement", "staff"];
const STAFF_SLOT = /\b(PB|SM|PR|AH|BO)-0\d\b/;

describe("the sweep covers every household", () => {
  it("has many heads, each offered a seat", () => {
    expect(heads.length).toBeGreaterThan(20);
    for (const id of heads) expect(clientSeatOffered(id)).toBe(true);
  });
});

describe("what a client's view and portal records carry", () => {
  for (const id of heads) {
    it(`${id}: no broker field, no staff slot, no other household`, () => {
      const v = clientView(book, id);
      const sc = portalScope(v, book)!;
      const mine = v.scope.personIds;
      const text = json(v) + json(sc);
      const found = BROKER_KEYS.filter((k) => text.includes(`"${k}"`));
      expect(found, `${id} carries broker fields`).toEqual([]);
      // The handler slot is the one staff reference a client may see in
      // the view; the portal records carry none.
      expect(json(sc), id).not.toMatch(STAFF_SLOT);
      // Every other client's name stays out of every word the pages show.
      const shown = json(sc);
      // A name the household itself carries (two clients may share one)
      // is not a leak.
      const own = new Set(v.people.map((x) => x.name));
      for (const c of book.clients) {
        if (mine.has(c.id) || c.name.length < 6 || own.has(c.name)) continue;
        expect(shown, `${id} leaks ${c.id} ${c.name}`)
          .not.toContain(c.name);
      }
    });
  }
});

describe("the route guard refuses every other household's record", () => {
  const roots = ["cover", "claims", "payments", "documents", "messages",
    "profile"];
  const kinds: [string, (s: ReturnType<typeof clientScope>) =>
    ReadonlySet<string>][] = [
    ["policy", (s) => s.policyIds], ["claim", (s) => s.claimIds],
    ["invoice", (s) => s.invoiceIds], ["document", (s) => s.documentIds],
    ["vehicle", (s) => s.vehicleIds]];
  const all = new Map<string, string>();
  for (const p of book.policies) all.set(p.id, "policy");
  for (const c of book.claims) all.set(c.id, "claim");
  for (const i of book.invoices) all.set(i.id, "invoice");
  for (const d of book.documents) all.set(d.id, "document");
  for (const x of book.vehicles) all.set(x.id, "vehicle");
  for (const id of heads) {
    it(`${id}: own opens, others refused`, () => {
      const scope = clientScope(book, id);
      const viewer = { scope, broker: true };
      const own = new Set(kinds.flatMap(([, f]) => [...f(scope)]));
      for (const [rid] of all) {
        for (const root of roots) {
          const d = clientPathDecision(viewer,
            { section: "client", rest: [root, rid] });
          expect(d.allowed, `${id} ${root}/${rid}`).toBe(own.has(rid));
        }
      }
    });
  }
});

describe("an invite link signs in only its own client", () => {
  const invites = { "cli-016": { clientId: "cli-016", token: "inv_a",
    sentOn: "2026-10-27", sentBy: "gm" as const, sends: 1,
    state: "sent" as const } };
  it("a signed-out visitor or staff opens it", () => {
    expect(inviteFor({ brokerInvites: invites }, "inv_a", null)).not
      .toBeNull();
  });
  it("its own client opens it", () => {
    expect(inviteFor({ brokerInvites: invites }, "inv_a", "cli-016")).not
      .toBeNull();
  });
  it("another signed-in client is refused", () => {
    expect(inviteFor({ brokerInvites: invites }, "inv_a", "cli-053"))
      .toBeNull();
  });
});
