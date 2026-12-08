import type { Action } from "../../demo/state";
import { empOfSlot } from "../../broker-book/staff";
import type { Prefill } from "../known";
import type { BuyInput } from "./sale";
import { buildSale } from "./sale";
import { insurerName } from "./plans";
import type { Contact } from "./model";
import { deskEmirate, draftKey, offerOf, type HealthAction } from "./state";

/**
 * The plain actions the journey dispatches to the demo store, in the
 * order that matters: the sales desk's step first (it makes the lead, the
 * opportunity and the placement), then this module's own record of
 * what was bought. No CRM code is imported here.
 */
const DESK = "emp-017";
/** The tasks of a new online lead wait with the sales team manager
 * (the slot table's SM-01), who gives the lead out. */
const MANAGER = empOfSlot("SM-01");

const src = (campaignId: string | null): { source?: string } =>
  campaignId === null ? {} : { source: "campaign" };

/** One step of a campaign recipient's journey, counted on that
 * campaign's results (module broker-campaigns), as the motor journey
 * does. Nothing for an open link or a person no campaign sent to. */
export function trackAction(pre: Prefill | null,
  step: "opened" | "started" | "quotes" | "bought", on: string,
  premiumFils = 0): Action | null {
  if (pre === null || pre.campaignId === null) return null;
  return { type: "broker-campaign-event", event: {
    campaignId: pre.campaignId, leadId: pre.leadId, line: "health", step,
    at: `${on}T10:00`, premiumFils, commissionFils: 0 } };
}

export function saveActions(c: Contact, family: boolean,
  emirate: "dubai" | "abu-dhabi" | "northern", campaignId: string | null,
  summary: string, on: string): Action[] {
  const key = draftKey(c.email);
  const note = `Started a health quote online. ${summary}` +
    (campaignId === null ? "" : ` Campaign ${campaignId}.`);
  return [
    { type: "broker-health-lead", key, name: c.name.trim(),
      email: c.email.trim(), phone: c.phone.trim(),
      offerType: offerOf(family), emirate: deskEmirate(emirate), note,
      by: DESK, on },
    { type: "bfh-save", contact: c, campaignId, on } as HealthAction,
  ];
}

/** The two actions of a purchase, or null when it is not valid. */
export function buyActions(buy: BuyInput, seq: number): Action[] | null {
  const built = buildSale(buy, seq);
  if (built === null) return null;
  const { sale, plan } = built;
  const family = buy.applicant.people.length > 1;
  return [
    { type: "broker-health-sale", saleId: sale.id,
      key: draftKey(sale.contact.email), clientId: sale.clientId,
      name: sale.contact.name, email: sale.contact.email,
      phone: sale.contact.phone, offerType: offerOf(family),
      emirate: deskEmirate(sale.emirate),
      note: `Bought ${plan.name} online.`, insurerId: plan.insurerId,
      insurerName: insurerName(plan.insurerId), planName: plan.name,
      netFils: sale.netFils, totalFils: sale.totalFils,
      review: sale.review, ...src(buy.campaignId), tasksTo: MANAGER,
      by: DESK, on: buy.on },
    { type: "bfh-buy", buy } as HealthAction,
  ];
}
