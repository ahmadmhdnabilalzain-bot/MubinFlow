import type { DemoState } from "../../demo/state";
import type { Contact, Draft, OnlineSale } from "./model";
import { insurerName } from "./plans";
import { buildSale, emailOk, phoneOk, type BuyInput } from "./sale";
import { captureLead, sellOnline } from "./staff.crm";

/**
 * The health journey's slice: unfinished quotes (one per email, with
 * the CRM lead and the follow-up task) and finished purchases. The
 * staff story itself lives in the CRM (staff.ts); this slice keeps
 * what the CRM has no place for: the family, the plan, the declaration
 * result and the receipt, which the client app and Client 360 read.
 */
export interface HealthSlice {
  bfHealth: { drafts: Record<string, Draft>; sales: readonly OnlineSale[] };
}

export const HEALTH_INITIAL: HealthSlice = {
  bfHealth: { drafts: {}, sales: [] },
};

export type HealthAction =
  | { type: "bfh-save"; contact: Contact; family: boolean;
    emirate: "dubai" | "abu-dhabi" | "northern"; campaignId: string | null;
    summary: string; on: string }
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
export const crmEmirate = (e: "dubai" | "abu-dhabi" | "northern"): string =>
  e === "northern" ? "sharjah" : e;

const offerOf = (family: boolean): string =>
  family ? "medical-family" : "medical-individual";

function save(s: DemoState, a: Extract<HealthAction,
  { type: "bfh-save" }>): DemoState {
  const c = a.contact;
  if (c.name.trim() === "" || !emailOk(c.email) || !phoneOk(c.phone)) {
    return s;
  }
  const key = draftKey(c.email);
  const was = s.bfHealth.drafts[key];
  if (was !== undefined) return s;
  const got = captureLead(s, { name: c.name.trim(), email: c.email.trim(),
    phone: c.phone.trim(), offerType: offerOf(a.family),
    emirate: crmEmirate(a.emirate), campaignId: a.campaignId,
    note: `Started a health quote online. ${a.summary}` +
      (a.campaignId === null ? "" : ` Campaign ${a.campaignId}.`),
    on: a.on }, { leadId: null, followUpId: null });
  const draft: Draft = { id: key, name: c.name.trim(),
    email: c.email.trim(), phone: c.phone.trim(), savedOn: a.on,
    campaignId: a.campaignId, leadId: got.leadId,
    followUpId: got.followUpId, done: false };
  return { ...got.s, bfHealth: { ...s.bfHealth,
    drafts: { ...s.bfHealth.drafts, [key]: draft } } };
}

function buy(s: DemoState, a: Extract<HealthAction,
  { type: "bfh-buy" }>): DemoState {
  const built = buildSale(a.buy, s.bfHealth.sales.length + 1);
  if (built === null) return s;
  const { sale, plan } = built;
  const key = draftKey(sale.contact.email);
  const draft = s.bfHealth.drafts[key];
  const family = a.buy.applicant.people.length > 1;
  const out = sellOnline(s, { name: sale.contact.name,
    email: sale.contact.email, phone: sale.contact.phone,
    offerType: offerOf(family), emirate: crmEmirate(sale.emirate),
    campaignId: sale.campaignId, on: a.buy.on,
    note: `Bought ${plan.name} online.`, leadId: draft?.leadId ?? null,
    followUpId: draft?.followUpId ?? null, insurerId: plan.insurerId,
    insurerName: insurerName(plan.insurerId),
    planName: plan.name, netFils: sale.netFils,
    totalFils: sale.totalFils, review: sale.review });
  const kept: OnlineSale = { ...sale, leadId: out.leadId,
    oppId: out.oppId, placementId: out.placementId };
  const nextDraft: Draft = { ...(draft ?? { id: key, name: sale.contact.name,
    email: sale.contact.email, phone: sale.contact.phone,
    savedOn: a.buy.on, campaignId: sale.campaignId, leadId: out.leadId,
    followUpId: null }), done: true };
  // The premium book names the client by the placement's company id.
  const placed = (out.s.crm.placements ?? []).map((x) =>
    x.id === out.placementId ? { ...x, companyId: sale.clientId } : x);
  return { ...out.s, crm: { ...out.s.crm, placements: placed },
    bfHealth: { sales: [...s.bfHealth.sales, kept],
    drafts: { ...s.bfHealth.drafts, [key]: nextDraft } } };
}

export function reduceHealth(s: DemoState, a: HealthAction): DemoState {
  switch (a.type) {
    case "bfh-save": return save(s, a);
    case "bfh-buy": return buy(s, a);
  }
}
