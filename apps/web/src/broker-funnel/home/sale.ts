import { inputOf, formProblem, type Form } from "./form";
import type { Contact, HomeSale, PayMethod } from "./model";
import {
  addDays, homeDetails, homeInsurerById, quoteHome, type HomeInput,
} from "./source";

/**
 * What a purchase leaves behind, built from the buyer's form. The price
 * is always worked out again from the insurer and the home here, never
 * trusted from the screen. Ids follow the order of sales, so a replay
 * or a reload gives the same ones. Pure.
 */
export interface BuyInput {
  form: Form;
  insurerId: string;
  method: PayMethod;
  campaignId: string | null;
  on: string;
}

const pad = (n: number): string => String(n).padStart(4, "0");

export const saleIdOf = (seq: number): string => `hsl-${pad(seq)}`;
export const clientIdOf = (seq: number): string => `cli-hm-${pad(seq)}`;

/** A client made by an online home purchase. */
export const isHomeClientId = (id: string): boolean =>
  /^cli-hm-\d{4}$/.test(id);

/** The sale for a purchase, or null when something is invalid. */
export function buildSale(b: BuyInput, seq: number): HomeSale | null {
  const insurer = homeInsurerById(b.insurerId);
  if (insurer === undefined || formProblem(b.form) !== null) return null;
  const input: HomeInput = inputOf(b.form);
  const q = quoteHome(input, insurer);
  const contact: Contact = { name: b.form.contact.name.trim(),
    email: b.form.contact.email.trim(), phone: b.form.contact.phone.trim() };
  const address = b.form.address.trim();
  return { id: saleIdOf(seq), clientId: clientIdOf(seq), contact, address,
    input, insurerId: insurer.id, lines: q.lines, netFils: q.netFils,
    vatFils: q.vatFils, totalFils: q.totalFils,
    details: homeDetails(input, insurer, address), boughtOn: b.on,
    start: b.on, end: addDays(b.on, 364), method: b.method,
    receiptNo: `RC-HM-${pad(seq)}`, campaignId: b.campaignId,
    leadId: null, oppId: null, placementId: null };
}
