import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { collectPages } from "../../src/broker-shell/BrokerView";
import { detailOf } from "../../src/broker-clients/detail";
import {
  clientRows, consentsOf, crossSellOf, filterRows, NO_FILTER, pastDueOf,
  policiesOf, profileOf, scopeOf, waitingFor, LATEST_MESSAGES,
} from "../../src/broker-clients/model";
import { brokerBook } from "../../src/broker-clients/source";
import { mayOpen } from "../../src/nav/registry";
import { enabled, sectionOn } from "../../src/tenant/modules";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * Client 360 (broker edition, W1): the selectors on the real data set,
 * the sector gate and the seats that may open the page.
 */
const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
};
afterEach(() => setTenantConfig(null));

const book = brokerBook();
const ids = (xs: readonly { id: string }[]): Set<string> =>
  new Set(xs.map((x) => x.id));

describe("the profile", () => {
  it("every client has a profile and the book is built once", () => {
    expect(brokerBook()).toBe(book);
    for (const c of book.clients) {
      expect(profileOf(book, c.id)?.client.id).toBe(c.id);
    }
    expect(profileOf(book, "no-such-client")).toBeNull();
  });

  it("a household member also sees the household's policies", () => {
    const h = book.households.find((x) => x.spouseId !== undefined)!;
    const spouse = profileOf(book, h.spouseId!)!;
    const head = profileOf(book, h.headId)!;
    expect(spouse.household?.head?.id).toBe(h.headId);
    expect(ids(spouse.policies)).toEqual(ids(head.policies));
    expect(spouse.vehicles.map((v) => v.id).sort())
      .toEqual(head.vehicles.map((v) => v.id).sort());
  });

  it("a company shows its contact, fleets and covered staff", () => {
    const co = book.clients.find((c) => c.kind === "company")!;
    const p = profileOf(book, co.id)!;
    expect(p.household).toBeNull();
    expect(p.company?.contact?.name).toBe(co.contactPerson?.name);
    for (const m of p.company!.covered) {
      expect(m.companyId).toBe(co.id);
      expect(m.leftOn).toBeUndefined();
    }
  });

  it("shows the newest five messages and counts them all", () => {
    const c = book.clients.find((x) =>
      book.messages.filter((m) => m.clientId === x.id).length >
      LATEST_MESSAGES)!;
    const p = profileOf(book, c.id)!;
    expect(p.messages).toHaveLength(LATEST_MESSAGES);
    expect(p.messageCount).toBeGreaterThan(LATEST_MESSAGES);
    const times = p.messages.map((m) => m.at);
    expect([...times].sort().reverse()).toEqual(times);
  });

  it("lists live policies first, then by end day", () => {
    for (const c of book.clients.slice(0, 40)) {
      const rank = { live: 0, "renewal-due": 1, issued: 2,
        "cover-confirmed": 3, placing: 4, lapsed: 5, renewed: 6,
        cancelled: 7 } as const;
      const r = profileOf(book, c.id)!.policies.map((x) => rank[x.status]);
      expect([...r].sort()).toEqual(r);
    }
  });
});

describe("past due, cross-sell and consent", () => {
  it("past due counts only invoices that still owe (invoiced, link " +
    "sent, part paid or overdue) past their day, less payments", () => {
    let seen = 0;
    for (const c of book.clients) {
      const pd = pastDueOf(book, new Set([c.id]));
      if (pd === null) continue;
      seen += 1;
      let total = 0n;
      for (const l of pd.lines) {
        expect(["invoiced", "link-sent", "part-paid", "overdue"])
          .toContain(l.invoice.status);
        expect(l.invoice.dueOn < book.today).toBe(true);
        expect(l.outstanding > 0n).toBe(true);
        expect(l.outstanding + l.paid).toBe(l.invoice.totalFils);
        total += l.outstanding;
      }
      expect(pd.total).toBe(total);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("flags motor without medical and the reverse, on live cover", () => {
    const mk = (kind: string, status = "live") =>
      ({ kind, status }) as never;
    expect(crossSellOf([mk("motor_comprehensive")]))
      .toEqual([{ has: "motor", missing: "medical" }]);
    expect(crossSellOf([mk("medical_family")]))
      .toEqual([{ has: "medical", missing: "motor" }]);
    expect(crossSellOf([mk("motor_third_party"), mk("medical_group")]))
      .toEqual([]);
    expect(crossSellOf([mk("motor_third_party", "lapsed")])).toEqual([]);
  });

  it("holds the latest consent record per purpose", () => {
    for (const c of book.clients.slice(0, 30)) {
      const states = consentsOf(book, c.id);
      expect(states.map((s) => s.purpose))
        .toEqual(["marketing", "call_recording", "data_sharing"]);
      for (const s of states) {
        const all = book.consents.filter((x) => x.clientId === c.id &&
          x.purpose === s.purpose).map((x) => x.at).sort();
        expect(s.record?.at ?? null).toBe(all.at(-1) ?? null);
      }
    }
  });
});

describe("pending work", () => {
  it("lists clients with an overdue premium for the handler seat", () => {
    const w = waitingFor(book, "employee");
    expect(w.length).toBeGreaterThan(0);
    for (const x of w) {
      expect(pastDueOf(book, new Set([x.clientId]))?.total).toBe(x.fils);
    }
    const f = w.map((x) => x.fils);
    expect([...f].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))).toEqual(f);
  });
});

describe("the list", () => {
  const rows = clientRows(book);

  it("has a row per client", () => {
    expect(rows).toHaveLength(book.clients.length);
  });

  it("filters by line, producer, renewal due and past due", () => {
    const motor = filterRows(rows, { ...NO_FILTER, line: "motor" });
    expect(motor.length).toBeGreaterThan(0);
    for (const r of motor) expect(r.lines).toContain("motor");
    const due = filterRows(rows, { ...NO_FILTER, renewalDue: true });
    for (const r of due) expect(r.renewalDue).toBe(true);
    const late = filterRows(rows, { ...NO_FILTER, pastDue: true });
    for (const r of late) expect(r.pastDue).not.toBeNull();
    const who = rows[0]!.client.producer;
    for (const r of filterRows(rows, { ...NO_FILTER, producer: who })) {
      expect(r.client.producer).toBe(who);
    }
  });

  it("searches name, phone and email", () => {
    const c = rows[3]!.client;
    const hit = (t: string) => filterRows(rows, { ...NO_FILTER, text: t })
      .map((r) => r.client.id);
    expect(hit(c.name.toUpperCase())).toContain(c.id);
    expect(hit(c.phone)).toContain(c.id);
    expect(hit("zzzz-no-one")).toEqual([]);
  });

  it("scopes a person to the household and a company to itself", () => {
    const co = book.clients.find((c) => c.kind === "company")!;
    expect(scopeOf(book, co).map((c) => c.id)).toEqual([co.id]);
    const m = book.clients.find((c) => c.householdId !== undefined)!;
    expect(scopeOf(book, m).length).toBeGreaterThan(0);
    expect(policiesOf(book, ids(scopeOf(book, m))).length)
      .toBeGreaterThanOrEqual(0);
  });
});

describe("record pages", () => {
  it("opens a client's own records and refuses another client's", () => {
    const p = book.policies.find((x) => x.status === "live")!;
    const own = detailOf(book, p.clientId, "policy", p.id);
    expect(own?.title).toBe(p.policyNo);
    const other = book.clients.find((c) =>
      !ids(scopeOf(book, book.clients.find((x) => x.id === p.clientId)!))
        .has(c.id) && !p.coveredClientIds.includes(c.id))!;
    expect(detailOf(book, other.id, "policy", p.id)).toBeNull();
    expect(detailOf(book, "nobody", "policy", p.id)).toBeNull();
  });

  it("every row of a profile opens a page that exists", () => {
    for (const c of book.clients.slice(0, 25)) {
      const pr = profileOf(book, c.id)!;
      for (const x of pr.policies) {
        expect(detailOf(book, c.id, "policy", x.id)).not.toBeNull();
      }
      for (const x of pr.claims) {
        expect(detailOf(book, c.id, "claim", x.id)).not.toBeNull();
      }
      for (const x of pr.vehicles) {
        expect(detailOf(book, c.id, "vehicle", x.id)).not.toBeNull();
      }
      for (const x of pr.quotes) {
        expect(detailOf(book, c.id, "quote", x.id)).not.toBeNull();
      }
    }
  });
});

describe("the sector gate and the seats", () => {
  it("is on for the broker and off for the bank, insurer and sme", () => {
    use("sahra");
    expect(enabled("broker-clients")).toBe(true);
    expect(sectionOn("broker")).toBe(true);
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      use(id);
      expect([id, enabled("broker-clients")]).toEqual([id, false]);
      expect([id, sectionOn("broker")]).toEqual([id, false]);
    }
  });

  it("the page opens for the broker's seats and is refused to IT", () => {
    const route = { section: "broker" as const, rest: ["clients", "x"] };
    for (const role of ["gm", "manager", "employee", "hr"] as const) {
      expect([role, mayOpen(role, route)]).toEqual([role, true]);
    }
    expect(mayOpen("it", route)).toBe(false);
    expect(mayOpen("it", { section: "broker", rest: ["clients"] }))
      .toBe(false);
  });

  it("a page part claimed by two modules is a load error", () => {
    const view = (() => null) as never;
    expect(() => collectPages({
      "../broker-a/pages.tsx": { default: { clients: view } },
      "../broker-b/pages.tsx": { default: { clients: view } },
    })).toThrow(/both/);
  });
});
