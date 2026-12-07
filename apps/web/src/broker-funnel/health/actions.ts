import type { Action } from "../../demo/state";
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
      review: sale.review, by: DESK, on: buy.on },
    { type: "bfh-buy", buy } as HealthAction,
  ];
}
