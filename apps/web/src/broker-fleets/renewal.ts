import { fils } from "@payroll/engine";
import {
  addOption, create, setNotes, type MotorRisk, type Quotation,
} from "../quotebuilder";
import { aedText } from "../broker-quotes/fields";
import type { BrokerBook, Policy } from "../demo/data/adapter";
import { riskOf } from "./pricing";
import { discountRuleWords } from "./rules";
import type { FleetView } from "./view";

/**
 * The renewal quotation "Start fleet renewal" opens: one fleet option
 * whose premium is the fleet's annual premium with the multi-car
 * discount already taken off, and the working in plain words. It is a
 * draft held by the producer: nothing here says an insurer has agreed.
 */
export function renewalQuotation(i: { id: string; book: BrokerBook;
  view: FleetView; policy: Policy; today: string; name: string })
  : Quotation | null {
  const first = i.view.rows[0];
  if (first === undefined || i.view.clientId === null) return null;
  const owner = i.book.clients.find((c) => c.id === i.view.clientId);
  const risk: MotorRisk = riskOf(first.vehicle, owner?.emirate ?? "Dubai",
    first.vehicle.use);
  const net = fils(i.view.motorPremiumFils - i.view.discountFils);
  const insurer = i.book.insurers.find((x) => x.id === i.policy.insurerId);
  const pct = `${i.view.discountBps / 100}%`;
  const q = create({ id: i.id, clientRef: i.view.clientId, risk,
    createdOn: i.today });
  const withOption = addOption(q, { id: `${i.id}-fleet`, line: "motor",
    insurerId: i.policy.insurerId, insurerName: insurer?.name ?? "Insurer",
    product: "Fleet comprehensive, renewal", premium: net,
    addOns: [], excess: fils(0n), terms: [],
    why: [`${i.view.count} vehicles, annual premium AED ` +
      `${aedText(i.view.motorPremiumFils)} before the discount.`,
    `Multi-car discount ${pct}: AED ${aedText(i.view.discountFils)} off.`,
    discountRuleWords(),
    "Demo: the figure is the sample panel's, not an insurer's offer."] });
  return setNotes(withOption, `Renewal of ${i.name}: ${i.view.count} ` +
    `vehicles, ${pct} multi-car discount carried.`, "");
}

/** Who acts next on the renewal quotation, in plain words. */
export function renewalNext(slot: string): string {
  const who = slot.startsWith("AH") ? "The account handler"
    : slot.startsWith("PB") ? "The principal broker"
      : slot.startsWith("SM") ? "The sales manager" : "The producer";
  return `${who} reviews the draft, issues it and shares it with the ` +
    "client. Nothing is placed until the client accepts.";
}
