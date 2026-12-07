import type { DemoState } from "../../demo/state";
import type { Contact, Draft, OnlineSale } from "./model";
import { buildSale, emailOk, phoneOk, type BuyInput } from "./sale";

/**
 * The health journey's slice: unfinished quotes (one per email) and
 * finished purchases. The staff story is the CRM's: the journey
 * dispatches `broker-health-lead` and `broker-health-sale` (handled in
 * src/crm, see actions.ts here) just before these, so by the time this
 * reducer runs the CRM has made the lead, the opportunity and the
 * placement, and their ids are read back from the CRM's own record of
 * the sale. This slice keeps what the CRM has no place for: the
 * family, the plan, the declaration result and the receipt, which the
 * client app and Client 360 read.
 */
export interface HealthSlice {
  bfHealth: { drafts: Record<string, Draft>; sales: readonly OnlineSale[] };
}

export const HEALTH_INITIAL: HealthSlice = {
  bfHealth: { drafts: {}, sales: [] },
};

export type HealthAction =
  | { type: "bfh-save"; contact: Contact; campaignId: string | null;
    on: string }
  | { type: "bfh-buy"; buy: BuyInput };

/** One draft per person: the same email is the same draft. */
export function draftKey(email: string): string {
  let h = 0x811c9dc5;
  const text = email.trim().toLowerCase();
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return `qd-${h.toString(16).padStart(8, "0")}`;
}

/** The CRM template's emirate value for a visa emirate. */
export const deskEmirate = (e: "dubai" | "abu-dhabi" | "northern"): string =>
  e === "northern" ? "sharjah" : e;

export const offerOf = (family: boolean): string =>
  family ? "medical-family" : "medical-individual";

function save(s: DemoState, a: Extract<HealthAction,
  { type: "bfh-save" }>): DemoState {
  const c = a.contact;
  if (c.name.trim() === "" || !emailOk(c.email) || !phoneOk(c.phone)) {
    return s;
  }
  const key = draftKey(c.email);
  if (s.bfHealth.drafts[key] !== undefined) return s;
  const made = s.crm.healthLeads?.[key];
  const draft: Draft = { id: key, name: c.name.trim(),
    email: c.email.trim(), phone: c.phone.trim(), savedOn: a.on,
    campaignId: a.campaignId, leadId: made?.leadId ?? null,
    followUpId: made?.followUpId ?? null, done: false };
  return { ...s, bfHealth: { ...s.bfHealth,
    drafts: { ...s.bfHealth.drafts, [key]: draft } } };
}

function buy(s: DemoState, a: Extract<HealthAction,
  { type: "bfh-buy" }>): DemoState {
  const built = buildSale(a.buy, s.bfHealth.sales.length + 1);
  if (built === null) return s;
  const { sale } = built;
  const key = draftKey(sale.contact.email);
  const story = s.crm.healthSales?.[sale.id];
  const kept: OnlineSale = { ...sale, leadId: story?.leadId ?? null,
    oppId: story?.oppId ?? null, placementId: story?.placementId ?? null };
  const draft = s.bfHealth.drafts[key];
  const next: Draft = { ...(draft ?? { id: key, name: sale.contact.name,
    email: sale.contact.email, phone: sale.contact.phone,
    savedOn: a.buy.on, campaignId: sale.campaignId,
    leadId: kept.leadId, followUpId: null }), done: true };
  return { ...s, bfHealth: { sales: [...s.bfHealth.sales, kept],
    drafts: { ...s.bfHealth.drafts, [key]: next } } };
}

export function reduceHealth(s: DemoState, a: HealthAction): DemoState {
  switch (a.type) {
    case "bfh-save": return save(s, a);
    case "bfh-buy": return buy(s, a);
  }
}
