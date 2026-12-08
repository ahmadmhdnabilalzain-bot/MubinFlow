import type { DemoState } from "../../demo/state";
import type { Contact, Draft, HomeClaim, HomeSale } from "./model";
import { buildSale, type BuyInput } from "./sale";
import { emailOk, phoneOk } from "./form";

/**
 * The home journey's slice: unfinished quotes (one per email) and
 * finished purchases. The staff story is the CRM's: the journey
 * dispatches `broker-health-lead` and `broker-health-sale` with the
 * offer type "home" (handled in src/crm) just before these, so by the
 * time this reducer runs the CRM has made the lead, the opportunity and
 * the placement, and their ids are read back from the CRM's own record.
 * This slice keeps what the CRM has no place for: the home, the covers
 * and the receipt, which the client app and Client 360 read.
 */
export interface HomeSlice {
  bfHome: { drafts: Record<string, Draft>; sales: readonly HomeSale[];
    claims: readonly HomeClaim[] };
}

export const HOME_INITIAL: HomeSlice = {
  bfHome: { drafts: {}, sales: [], claims: [] },
};

export type HomeAction =
  | { type: "bfm-save"; contact: Contact; campaignId: string | null;
    on: string }
  | { type: "bfm-buy"; buy: BuyInput }
  | { type: "bfm-claim"; claim: Omit<HomeClaim, "id" | "claimNo"> };

/** One draft per person: the same email is the same draft. */
export function draftKey(email: string): string {
  let h = 0x811c9dc5;
  const text = email.trim().toLowerCase();
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return `qh-${h.toString(16).padStart(8, "0")}`;
}

function save(s: DemoState, a: Extract<HomeAction,
  { type: "bfm-save" }>): DemoState {
  const c = a.contact;
  if (c.name.trim() === "" || !emailOk(c.email) || !phoneOk(c.phone)) {
    return s;
  }
  const key = draftKey(c.email);
  if (s.bfHome.drafts[key] !== undefined) return s;
  const made = s.crm.healthLeads?.[key];
  const draft: Draft = { id: key, name: c.name.trim(),
    email: c.email.trim(), phone: c.phone.trim(), savedOn: a.on,
    campaignId: a.campaignId, leadId: made?.leadId ?? null,
    followUpId: made?.followUpId ?? null, done: false };
  return { ...s, bfHome: { ...s.bfHome,
    drafts: { ...s.bfHome.drafts, [key]: draft } } };
}

function buy(s: DemoState, a: Extract<HomeAction,
  { type: "bfm-buy" }>): DemoState {
  const sale = buildSale(a.buy, s.bfHome.sales.length + 1);
  if (sale === null) return s;
  const key = draftKey(sale.contact.email);
  const story = s.crm.healthSales?.[sale.id];
  const kept: HomeSale = { ...sale, leadId: story?.leadId ?? null,
    oppId: story?.oppId ?? null, placementId: story?.placementId ?? null };
  const draft = s.bfHome.drafts[key];
  const next: Draft = { ...(draft ?? { id: key, name: sale.contact.name,
    email: sale.contact.email, phone: sale.contact.phone,
    savedOn: a.buy.on, campaignId: sale.campaignId,
    leadId: kept.leadId, followUpId: null }), done: true };
  return { ...s, bfHome: { ...s.bfHome, sales: [...s.bfHome.sales, kept],
    drafts: { ...s.bfHome.drafts, [key]: next } } };
}

function claim(s: DemoState, a: Extract<HomeAction,
  { type: "bfm-claim" }>): DemoState {
  const c = a.claim;
  if (c.description.trim() === "" || c.incidentOn > c.filedOn) return s;
  const n = s.bfHome.claims.length + 1;
  const pad = String(n).padStart(4, "0");
  return { ...s, bfHome: { ...s.bfHome, claims: [...s.bfHome.claims,
    { ...c, id: `hclm-${pad}`, claimNo: `HCL-${c.filedOn.slice(0, 4)}-${
      pad}` }] } };
}

export function reduceHome(s: DemoState, a: HomeAction): DemoState {
  switch (a.type) {
    case "bfm-save": return save(s, a);
    case "bfm-buy": return buy(s, a);
    case "bfm-claim": return claim(s, a);
  }
}
