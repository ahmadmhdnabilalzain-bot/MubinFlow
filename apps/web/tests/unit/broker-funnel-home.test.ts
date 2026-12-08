import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { buildBrokerBook as baseBook } from "@payroll/demo-data/broker/book";
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { withHomeSeeds } from "@payroll/demo-data/broker/home-seed";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import { stepOf } from "../../src/crm/issue-logic";
import { reduceCrm } from "../../src/crm/state";
import { issuedInvoices } from "../../src/broker-premiums/issued";
import { checkFields } from "../../src/broker-docread/checks";
import { readBrokerDocument } from "../../src/broker-docread/read";
import { SAMPLE_PAPERS, samplePdf }
  from "../../src/broker-docread/samples";
import { ctxOf } from "../../src/broker-assist/ctx";
import { reply } from "../../src/broker-assist/engine";
import type { Reply } from "../../src/broker-assist/types";
import { buyActions, saveActions } from "../../src/broker-funnel/home/actions";
import { withHomeSales, policyNosOf }
  from "../../src/broker-funnel/home/book";
import {
  emptyForm, formProblem, inputOf, settle, suggest, type Form,
} from "../../src/broker-funnel/home/form";
import { offersFor, differences }
  from "../../src/broker-funnel/home/offers";
import { buildSale } from "../../src/broker-funnel/home/sale";
import {
  HOME_INITIAL, draftKey, reduceHome,
} from "../../src/broker-funnel/home/state";
import {
  HOME_INSURERS, HOME_SEEDS, TODAY, ageFactorBp, homeProblem, quoteHome,
  securityDiscountBp, type HomeInput,
} from "../../src/broker-funnel/home/source";
import { setTenantConfig } from "../../src/tenant/tenant";

/** Home insurance for individuals (PL1): pricing, the journey's state,
 * the seeds, the staff story, the reader and the assistant. */
beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

const aed = (n: number): number => n * 100;
const apartment: HomeInput = { emirate: "dubai", dwelling: "apartment",
  tenure: "tenant", areaSqm: 110, builtYear: 2016, security: [],
  buildingFils: 0, contentsFils: aed(120_000), belongingsFils: 0,
  helpers: 0, liabilityAed: 0, accidental: false,
  moreAccommodation: false };
const villa: HomeInput = { ...apartment, dwelling: "villa",
  tenure: "owner", areaSqm: 320, builtYear: 2017,
  buildingFils: aed(2_000_000), contentsFils: aed(300_000) };

describe("pricing is in the UAE range", () => {
  it("contents only, rented apartment: a few hundred to about 600", () => {
    for (const i of HOME_INSURERS) {
      const net = quoteHome(apartment, i).netFils / 100;
      expect(net).toBeGreaterThanOrEqual(300);
      expect(net).toBeLessThanOrEqual(650);
    }
  });

  it("building plus contents, villa: about 0.05% to 0.10% and 0.4%", () => {
    for (const i of HOME_INSURERS) {
      const net = quoteHome(villa, i).netFils / 100;
      expect(net).toBeGreaterThanOrEqual(1500);
      expect(net).toBeLessThanOrEqual(3500);
    }
  });

  it("a small contents sum pays the least premium, not less", () => {
    const tiny = { ...apartment, contentsFils: aed(20_000) };
    for (const i of HOME_INSURERS) {
      expect(quoteHome(tiny, i).netFils / 100).toBeGreaterThanOrEqual(
        i.minContentsAed * 0.9);
    }
  });

  it("is whole fils, VAT is 5% half up and total adds up", () => {
    for (const i of HOME_INSURERS) {
      const q = quoteHome({ ...villa, helpers: 2, liabilityAed: 250_000,
        accidental: true, moreAccommodation: true,
        belongingsFils: aed(25_000) }, i);
      expect(Number.isInteger(q.netFils)).toBe(true);
      expect(q.netFils).toBe(q.lines.reduce((n, l) => n + l.premiumFils,
        0));
      expect(q.vatFils).toBe(Math.floor((q.netFils * 5 + 50) / 100));
      expect(q.totalFils).toBe(q.netFils + q.vatFils);
    }
  });

  it("emirate, age and security move the price the right way", () => {
    const najma = HOME_INSURERS[0]!;
    const base = quoteHome(villa, najma).netFils;
    expect(quoteHome({ ...villa, emirate: "sharjah" }, najma).netFils)
      .toBeLessThan(base);
    expect(quoteHome({ ...villa, builtYear: 1995 }, najma).netFils)
      .toBeGreaterThan(base);
    expect(quoteHome({ ...villa, security: ["alarm", "guard"] }, najma)
      .netFils).toBeLessThan(base);
    expect(ageFactorBp(2024)).toBe(10000);
    expect(ageFactorBp(2015)).toBe(10500);
    expect(ageFactorBp(2005)).toBe(11500);
    expect(securityDiscountBp(["alarm", "guard", "cctv", "smoke"]))
      .toBe(800);
  });

  it("the insurers really differ: excess, limits, optional covers", () => {
    const list = offersFor({ ...villa, contentsFils: aed(300_000) });
    expect(new Set(list.map((o) => o.insurer.excessContentsAed)).size)
      .toBeGreaterThan(2);
    expect(new Set(list.map((o) => o.insurer.itemLimitAed)).size)
      .toBeGreaterThan(2);
    expect(list.filter((o) => o.insurer.accidental === "included"))
      .toHaveLength(1);
    expect(list[0]!.quote.totalFils).toBeLessThan(list[1]!.quote.totalFils);
    // Badges need a strictly better figure.
    expect(list.filter((o) => o.badges.includes("cheapest")))
      .toHaveLength(1);
    const rows = differences(list[0]!, villa).map((r) => r.key);
    expect(rows).toContain("excess");
    expect(rows).toContain("rent");
  });

  it("the broker's commission rate on home is the table's", () => {
    for (const i of HOME_INSURERS) {
      expect(i.commissionBps).toBeGreaterThanOrEqual(1200);
      expect(i.commissionBps).toBeLessThanOrEqual(1800);
    }
  });
});

describe("what a buyer may ask for", () => {
  it("a tenant, or an apartment, has no building cover", () => {
    expect(homeProblem({ ...apartment, buildingFils: aed(500_000) }))
      .toContain("tenant");
    expect(homeProblem({ ...apartment, tenure: "owner",
      buildingFils: aed(500_000) })).toContain("villas");
    expect(homeProblem(villa)).toBeNull();
  });

  it("sums, size, year, helpers and liability are bounded", () => {
    expect(homeProblem({ ...apartment, areaSqm: 5 })).toContain("size");
    expect(homeProblem({ ...apartment, builtYear: 1950 })).toContain("year");
    expect(homeProblem({ ...apartment, contentsFils: aed(5000) }))
      .toContain("Contents");
    expect(homeProblem({ ...apartment, helpers: 9 })).toContain("helpers");
    expect(homeProblem({ ...apartment, liabilityAed: 123 }))
      .toContain("liability");
    expect(homeProblem({ ...apartment, contentsFils: 0 }))
      .toContain("at least one");
    expect(homeProblem({ ...apartment, contentsFils: 0, buildingFils: 0,
      accidental: true, helpers: 1 })).toContain("needs contents");
  });
});

const filled = (): Form => ({ ...emptyForm({ name: "Layla Demo Rahman",
  email: "layla@example.test", phone: "+971 50 555 0142" }),
address: "Villa 14, Demo Palms Community, Dubai", dwelling: "villa",
tenure: "owner", area: "320", built: "2017", building: true,
buildingAed: "2000000", contentsAed: "300000" });

describe("the journey's form and sale", () => {
  it("turns strings into fils and checks every part", () => {
    const f = filled();
    expect(inputOf(f).buildingFils).toBe(aed(2_000_000));
    expect(formProblem(f)).toBeNull();
    expect(formProblem({ ...f, contact: { ...f.contact, email: "x" } }))
      .toContain("email");
    expect(formProblem({ ...f, address: "" })).toContain("address");
    expect(formProblem({ ...f, area: "5" })).toContain("size");
    expect(formProblem({ ...f, buildingAed: "" })).toContain("rebuild");
  });

  it("settle drops building cover for a tenant", () => {
    expect(settle({ ...filled(), tenure: "tenant" }).building).toBe(false);
    expect(settle(filled()).building).toBe(true);
  });

  it("suggests sums from the size", () => {
    expect(suggest({ area: "320", dwelling: "villa" }).building)
      .toBeGreaterThan(1_000_000);
    expect(suggest({ area: "100", dwelling: "apartment" }).building)
      .toBe(0);
  });

  it("the sale is built from the form, never from a price on screen",
    () => {
      const sale = buildSale({ form: filled(), insurerId: "ins-sadaf",
        method: "card", campaignId: null, on: TODAY }, 1)!;
      const q = quoteHome(inputOf(filled()), HOME_INSURERS[2]!);
      expect(sale.id).toBe("hsl-0001");
      expect(sale.clientId).toBe("cli-hm-0001");
      expect(sale.totalFils).toBe(q.totalFils);
      expect(sale.end).toBe("2027-10-26");
      expect(sale.details.excess.length).toBeGreaterThan(0);
      expect(buildSale({ form: filled(), insurerId: "ins-none",
        method: "card", campaignId: null, on: TODAY }, 1)).toBeNull();
      expect(buildSale({ form: { ...filled(), address: "" },
        insurerId: "ins-sadaf", method: "card", campaignId: null,
        on: TODAY }, 1)).toBeNull();
    });
});

const host = (): DemoState => ({ ...INITIAL, role: "gm", seatGrants: [],
  readOnly: false, clientId: null, crm: crmStart(), ...HOME_INITIAL }) as
  unknown as DemoState;
/** Apply the plain actions as the demo store does: crm first. */
const run = (s: DemoState, acts: readonly unknown[]): DemoState =>
  acts.reduce<DemoState>((x, a) => (a as { type: string }).type
    .startsWith("broker-health") ? reduceCrm(x as never, a as never) as
    unknown as DemoState : reduceHome(x, a as never), s);
const buyIt = (s: DemoState, insurerId = "ins-sadaf"): DemoState =>
  run(s, buyActions({ form: filled(), insurerId, method: "card",
    campaignId: null, on: TODAY }, s.bfHome.sales.length + 1)!);

describe("the staff side of a home purchase", () => {
  it("an unfinished quote is a lead with a follow-up, once", () => {
    const c = filled().contact;
    const saved = run(host(), saveActions(c, "dubai", null,
      "villa, dubai.", TODAY));
    const w = world(saved.crm);
    const lead = w.leads.find((l) => l.email === c.email)!;
    expect(lead.source).toBe("online-quote");
    expect(lead.offerType).toBe("home");
    // Nobody owns an online lead: the manager's "New leads to assign".
    expect(lead.owner).toBe("");
    expect(saved.bfHome.drafts[draftKey(c.email)]!.done).toBe(false);
    const again = run(saved, saveActions(c, "dubai", null, "", TODAY));
    expect(world(again.crm).leads).toHaveLength(w.leads.length);
    expect(draftKey(c.email)).toMatch(/^qh-/);
  });

  it("a purchase issues the policy, invoice and receipt once", () => {
    const done = buyIt(run(host(), saveActions(filled().contact, "dubai",
      null, "", TODAY)));
    const sale = done.bfHome.sales[0]!;
    const w = world(done.crm);
    const opp = w.opps.find((o) => o.id === sale.oppId)!;
    expect(opp.stage).toBe("issued");
    expect(opp.offerType).toBe("home");
    expect(opp.owner).toBe("");
    const pl = (done.crm.placements ?? []).find((p) => p.id ===
      sale.placementId)!;
    expect(stepOf(pl)).toBe("issued");
    expect(pl.policyNo).toMatch(/^PN-HOM-2026-/);
    expect(pl.totalFils).toBe(sale.totalFils);
    const inv = issuedInvoices(done.crm.placements, new Set());
    expect(inv).toHaveLength(1);
    expect(inv[0]!.line).toBe("home");
    expect(inv[0]!.payment).not.toBeNull();
    // The same purchase again (a double press) adds nothing.
    const twice = run(done, buyActions({ form: filled(),
      insurerId: "ins-sadaf", method: "card", campaignId: null,
      on: TODAY }, 1)!);
    expect(twice.bfHome.sales.length).toBe(2);
    expect(issuedInvoices(twice.crm.placements, new Set()).length)
      .toBe(1);
    // The manager gives the lead out: the tasks wait with the manager.
    const task = w.activities.find((a) => a.recordId === sale.oppId);
    if (task !== undefined) expect(task.owner).toBe("emp-016");
  });

  it("the book gets the client, policy and invoice (Client 360)", () => {
    const done = buyIt(host());
    const sales = done.bfHome.sales;
    const nos = policyNosOf(sales, done.crm.placements);
    const book = withHomeSales(buildBrokerBook(), sales, nos);
    const pol = book.policies.find((p) => p.id === "pol-hm-0001")!;
    expect(pol.kind).toBe("home");
    expect(pol.status).toBe("live");
    expect(pol.home?.covers.length).toBeGreaterThan(1);
    expect(book.clients.some((c) => c.id === "cli-hm-0001")).toBe(true);
    expect(book.invoices.some((i) => i.policyId === pol.id &&
      i.status === "paid")).toBe(true);
    // With no sale the book itself comes back.
    const b = buildBrokerBook();
    expect(withHomeSales(b, [])).toBe(b);
  });

  it("a claim is kept with its number and needs words and a real day",
    () => {
      const claim = { policyId: "pol-hm-s5", policyNo: "NJM-2026-70005P",
        clientId: "cli-053", kind: "water" as const,
        incidentOn: "2026-10-26", description: "Pipe burst in the kitchen",
        photos: ["a.jpg"], filedOn: TODAY, status: "submitted" as const };
      const s = reduceHome(host(), { type: "bfm-claim", claim });
      expect(s.bfHome.claims[0]!.claimNo).toBe("HCL-2026-0001");
      expect(reduceHome(s, { type: "bfm-claim", claim:
        { ...claim, description: " " } }).bfHome.claims).toHaveLength(1);
      expect(reduceHome(s, { type: "bfm-claim", claim:
        { ...claim, incidentOn: "2026-11-01" } }).bfHome.claims)
        .toHaveLength(1);
    });
});

describe("the seeded home policies sit outside the pinned books", () => {
  const base = baseBook();
  const seeded = buildBrokerBook();

  it("the data set itself is unchanged", () => {
    expect(base.policies).toHaveLength(117);
    expect(base.policies.some((p) => p.kind === "home")).toBe(false);
  });

  it("five existing clients hold a home policy with a paid invoice", () => {
    const homes = seeded.policies.filter((p) => p.kind === "home");
    expect(homes).toHaveLength(HOME_SEEDS.length);
    for (const p of homes) {
      expect(seeded.clients.some((c) => c.id === p.clientId)).toBe(true);
      const inv = seeded.invoices.filter((i) => i.policyId === p.id);
      expect(inv).toHaveLength(1);
      expect(inv[0]!.status).toBe("paid");
      expect(inv[0]!.invoiceNo).toMatch(/^INV-2026-H\d{4}$/);
      expect(p.home).toBeDefined();
    }
  });

  it("no invoice, statement or expected commission moved", () => {
    const keep = (b: typeof base) => ({ s: b.statements,
      e: b.expectedCommissions, inv: b.invoices.filter((i) =>
        i.policyId === undefined || !i.policyId.startsWith("pol-hm-")) });
    expect(keep(seeded).s).toEqual(keep(base).s);
    expect(keep(seeded).e).toEqual(keep(base).e);
    expect(keep(seeded).inv).toEqual(keep(base).inv);
    expect(seeded.invoices.length - base.invoices.length)
      .toBe(HOME_SEEDS.length);
    // Late premium: only the book's own six invoices are unpaid and late.
    const late = (b: typeof base) => b.invoices.filter((i) =>
      i.status !== "paid" && i.dueOn < b.today && i.kind === "premium")
      .length;
    expect(late(seeded)).toBe(late(base));
  });

  it("renewals at 45, 30 and 15 days show the line", () => {
    const due = seeded.policies.filter((p) => p.kind === "home" &&
      p.status === "renewal-due");
    const days = due.map((p) => Math.round((Date.parse(p.end) -
      Date.parse(seeded.today)) / 86_400_000)).sort((a, b) => a - b);
    expect(days).toEqual([12, 26, 42]);
    const states = seeded.renewals.filter((r) => r.policyId
      .startsWith("pol-hm-")).map((r) => r.state).sort();
    expect(states).toEqual(["reminder-15", "reminder-30", "reminder-45"]);
    expect(seeded.policies.filter((p) => p.kind === "home" &&
      p.status === "live")).toHaveLength(2);
  });

  it("is pure: the same book in, the same seeds out", () => {
    expect(withHomeSeeds(base).policies.map((p) => p.policyNo))
      .toEqual(withHomeSeeds(base).policies.map((p) => p.policyNo));
  });
});

describe("the reader takes a title deed and a tenancy contract", () => {
  const T = { today: TODAY };
  const read = (id: string, c: object = T) => {
    const p = SAMPLE_PAPERS.find((x) => x.id === id)!;
    return readBrokerDocument(p.kind, { name: "x.pdf", mime: "",
      bytes: samplePdf(p) }, { ...T, ...c });
  };

  it("reads the fields of a deed and of a contract", async () => {
    const d = await read("deed-ok");
    expect(d.ok).toBe(true);
    expect(d.fields["owner"]).toBe("Layla Demo Rahman");
    expect(d.fields["emirate"]).toBe("Dubai");
    const t = await read("tenancy-ok");
    expect(t.fields["tenant"]).toBe("Layla Demo Rahman");
    expect(t.notes).toHaveLength(0);
  });

  it("notes, never blocks: expired, other name, other size, other emirate",
    async () => {
      const exp = await read("tenancy-expired");
      expect(exp.notes.map((n) => n.rule)).toContain("expired");
      expect(exp.notes.every((n) => n.severity !== undefined)).toBe(true);
      const name = await read("deed-other-name",
        { formName: "Layla Demo Rahman" });
      expect(name.notes.map((n) => n.rule)).toContain("name");
      const size = await read("tenancy-size", { formArea: 110 });
      expect(size.notes.map((n) => n.rule)).toContain("home-size");
      const em = await read("deed-ok", { formEmirate: "Sharjah" });
      expect(em.notes.map((n) => n.rule)).toContain("home-emirate");
      expect(checkFields("title_deed", { emirate: "Dubai", area: "320" },
        { today: TODAY, formEmirate: "Dubai", formArea: 320 }))
        .toHaveLength(0);
    });
});

describe("the assistant answers a home customer", () => {
  const book = buildBrokerBook();
  const faisal = ctxOf({ ...INITIAL, signedIn: true,
    clientId: "cli-053" } as DemoState, book)!;
  const nadia = ctxOf({ ...INITIAL, signedIn: true,
    clientId: "cli-099" } as DemoState, book)!;
  const text = (r: Reply): string => r.lines.map((l) =>
    l.t === "text" ? l.text : l.label).join("\n");

  it("is my laptop covered outside home?", () => {
    const r = reply("Is my laptop covered outside home?", faisal);
    expect(r.intent).toBe("belongings");
    expect(text(r)).toContain("personal belonging");
    expect(text(r)).toContain("Subject to the policy terms");
    expect(r.used).toMatch(/^From your policy NJM-2026-70005P/);
  });

  it("what is my excess? (home policy included)", () => {
    const r = reply("What is my excess?", faisal);
    expect(text(r)).toContain("each claim");
    expect(text(r)).toContain("home policy");
  });

  it("when does my home policy end?", () => {
    const r = reply("When does my home policy end?", faisal);
    expect(text(r)).toContain("home policy");
    expect(text(r)).toMatch(/\d{4}/);
    expect(text(r)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("a client with no home policy is pointed to a quote", () => {
    const r = reply("Is my laptop covered outside home?", nadia);
    expect(text(r)).toContain("cannot see a current home policy");
    expect(r.buttons.some((b) => "href" in b &&
      b.href === "#/get-quote/home")).toBe(true);
  });
});
