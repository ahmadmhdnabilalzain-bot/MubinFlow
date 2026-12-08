import type { Action } from "../../demo/state";
import { empOfSlot } from "../../broker-book/staff";
import type { Prefill } from "../known";
import type { Contact } from "./model";
import { buildSale, type BuyInput } from "./sale";
import { draftKey, type HomeAction } from "./state";
import { insurerName } from "./source";
import type { HomeEmirate } from "./source";

/**
 * The plain actions the journey dispatches to the demo store, in the
 * order that matters: the sales desk's step first (it makes the lead,
 * the opportunity and the placement), then this module's own record of
 * what was bought. No CRM code is imported here.
 */
const DESK = "emp-017";
/** The tasks of a new online lead wait with the sales team manager
 * (the slot table's SM-01), who gives the lead out. */
const MANAGER = empOfSlot("SM-01");

/** The offer type the desk's story uses for this line. */
export const OFFER = "home";

const src = (campaignId: string | null): { source?: string } =>
  campaignId === null ? {} : { source: "campaign" };

/** One step of a campaign recipient's journey, counted on that
 * campaign's results (module broker-campaigns). Nothing for an open
 * link or a person no campaign sent to. */
export function trackAction(pre: Prefill | null,
  step: "opened" | "started" | "quotes" | "bought", on: string,
  premiumFils = 0): Action | null {
  if (pre === null || pre.campaignId === null) return null;
  return { type: "broker-campaign-event", event: {
    campaignId: pre.campaignId, leadId: pre.leadId, line: "home", step,
    at: `${on}T10:00`, premiumFils, commissionFils: 0 } };
}

export function saveActions(c: Contact, emirate: HomeEmirate,
  campaignId: string | null, summary: string, on: string): Action[] {
  const key = draftKey(c.email);
  const note = `Started a home quote online. ${summary}` +
    (campaignId === null ? "" : ` Campaign ${campaignId}.`);
  return [
    { type: "broker-health-lead", key, name: c.name.trim(),
      email: c.email.trim(), phone: c.phone.trim(), offerType: OFFER,
      emirate, note, ...src(campaignId), tasksTo: MANAGER, by: DESK,
      on },
    { type: "bfm-save", contact: c, campaignId, on } as HomeAction,
  ];
}

/** The two actions of a purchase, or null when it is not valid. */
export function buyActions(buy: BuyInput, seq: number): Action[] | null {
  const sale = buildSale(buy, seq);
  if (sale === null) return null;
  const name = insurerName(sale.insurerId);
  return [
    { type: "broker-health-sale", saleId: sale.id,
      key: draftKey(sale.contact.email), clientId: sale.clientId,
      name: sale.contact.name, email: sale.contact.email,
      phone: sale.contact.phone, offerType: OFFER,
      emirate: sale.input.emirate, note: "Bought home cover online.",
      insurerId: sale.insurerId, insurerName: name, planName: "Home",
      netFils: sale.netFils, totalFils: sale.totalFils, review: false,
      ...src(buy.campaignId), tasksTo: MANAGER, by: DESK, on: buy.on },
    { type: "bfm-buy", buy } as HomeAction,
  ];
}
