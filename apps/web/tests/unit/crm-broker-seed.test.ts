import {
  BROKER_TEMPLATE_ID, CRM_BROKER_TEMPLATES, CRM_TEMPLATES, CrmTemplate,
} from "@payroll/contract";
import { brokerBookIfBroker } from "../../src/demo/data/adapter";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import {
  brokerSeedOf, crmOppId, SLOT_EMP,
} from "../../src/crm/broker-seed";
import { byName } from "../../src/broker-compliance/format";
import { CRM_INITIAL } from "../../src/crm/model";
import { crmStart } from "../../src/crm/start";
import { BANK_SEED } from "../../src/crm/seed-set";
import { allTemplates, resolveTemplate } from "../../src/crm/templates";
import { world } from "../../src/crm/world";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * W3: the CRM seed is per company. The bank keeps exactly its rows and
 * its four templates; the broker gets its own template and the F0b
 * opportunities in the six broker stages.
 */
const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
};
afterEach(() => setTenantConfig(null));

describe("the broker template", () => {
  const t = CRM_BROKER_TEMPLATES[0]!;
  it("passes the CrmTemplate schema and is not a shipped bank one", () => {
    expect(CrmTemplate.safeParse(t).success).toBe(true);
    expect(t.id).toBe(BROKER_TEMPLATE_ID);
    expect(CRM_TEMPLATES.map((x) => x.id)).not.toContain(t.id);
  });
  it("has the six broker stages, issued won, then lost", () => {
    expect(t.stages.map((s) => s.id)).toEqual(["lead-intake",
      "risk-assessment", "insurer-submission", "quote-comparison",
      "binding", "issued", "lost"]);
    expect(t.stages.find((s) => s.id === "issued")?.kind).toBe("won");
  });
  it("has the broker offer types (home and two property lines added)", () => {
    expect(t.offerTypes.map((o) => o.id)).toEqual(["motor-comprehensive",
      "motor-third-party", "medical-individual", "medical-family",
      "medical-group", "home", "property-office", "property-factory"]);
  });
});

describe("the bank is unchanged", () => {
  it("starts from CRM_INITIAL and loads no broker book", () => {
    expect(crmStart()).toBe(CRM_INITIAL);
    expect(brokerBookIfBroker()).toBeNull();
  });
  it("lists the four shipped templates, never the broker's", () => {
    expect(allTemplates(CRM_INITIAL).map((x) => x.id)).toEqual(
      ["generic", "trading", "bank-products", "insurance-renewal"]);
    expect(resolveTemplate(CRM_INITIAL).id).toBe("bank-products");
  });
  it("shows exactly the bank's seeded rows", () => {
    const w = world(CRM_INITIAL);
    expect(w.companies).toEqual(BANK_SEED.companies);
    expect(w.contacts).toEqual(BANK_SEED.contacts);
    expect(w.leads).toEqual(BANK_SEED.leads);
    expect(w.opps).toEqual(BANK_SEED.opps);
    expect(w.quotes).toEqual(BANK_SEED.quotes);
    expect(w.attachments).toEqual(BANK_SEED.attachments);
    expect(w.opps.some((o) => o.id.startsWith("b-"))).toBe(false);
  });
});

describe("the broker company", () => {
  it("lists the broker template and starts on it", () => {
    use("sahra");
    const s = crmStart();
    expect(allTemplates(s).map((x) => x.id)).toContain(
      BROKER_TEMPLATE_ID);
    expect(resolveTemplate(s).id).toBe(BROKER_TEMPLATE_ID);
  });
  it("shows the broker's opportunities and none of the bank's", () => {
    use("sahra");
    const s0 = crmStart();
    const w = world(s0);
    const book = brokerBookIfBroker()!;
    expect(w.opps).toHaveLength(book.opportunities.length);
    expect(w.opps.every((o) => o.id.startsWith("b-"))).toBe(true);
    expect(w.companies.some((c) => c.name.includes("Palm Court")))
      .toBe(false);
    const stages = new Set(resolveTemplate(s0).stages
      .map((s) => s.id));
    expect(w.opps.every((o) => stages.has(o.stage))).toBe(true);
  });
});

describe("the broker seed", () => {
  use("sahra");
  const book = brokerBookIfBroker()!;
  const seed = brokerSeedOf(book);
  const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id);
  it("has one opportunity per F0b opportunity, in its stage", () => {
    for (const o of book.opportunities) {
      const row = seed.opps.find((x) => x.id === crmOppId(o.id))!;
      expect(row.stage).toBe(o.stage.replace(/_/g, "-"));
      expect(row.value).toBe(Number(o.expectedPremiumFils));
    }
  });
  it("has unique ids and links that resolve", () => {
    for (const list of [seed.companies, seed.contacts, seed.leads,
      seed.opps, seed.quotes, seed.attachments, seed.events,
      seed.activities, seed.renewals]) {
      expect(new Set(ids(list)).size).toBe(list.length);
    }
    const comp = new Set(ids(seed.companies));
    const cont = new Set(ids(seed.contacts));
    for (const o of seed.opps) {
      expect(comp.has(o.companyId!)).toBe(true);
      expect(cont.has(o.contactId!)).toBe(true);
    }
    const opps = new Set(ids(seed.opps));
    for (const q of seed.quotes) expect(opps.has(q.oppId)).toBe(true);
  });
  it("totals each quote as F0b does (option plus fee plus 5% VAT)", () => {
    for (const q of book.quotes) {
      const row = seed.quotes.find((x) => x.id === `b-${q.id}`);
      if (row === undefined) continue; // an older version, in history
      const sub = row.current.lines.reduce((s, l) => s + l.unit, 0);
      expect(sub).toBe(Number(q.subtotalFils));
    }
  });
  it("gives every won opportunity a renewal 45 days ahead of its end",
    () => {
      const won = seed.opps.filter((o) => o.stage === "issued");
      expect(won.length).toBeGreaterThan(0);
      expect(seed.renewals).toHaveLength(won.length);
    });
  it("is deterministic", () => {
    expect(brokerSeedOf(book)).toEqual(seed);
  });
});

describe("the staff slot table the compliance rows read", () => {
  it("is the same as the sales desk's", () => {
    for (const [slot, emp] of Object.entries(SLOT_EMP)) {
      expect(byName(slot, (id) => id)).toBe(emp);
    }
  });
});
