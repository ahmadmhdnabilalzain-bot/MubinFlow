import type { Quotation } from "../quotebuilder";
import { totals } from "../quotebuilder";
import { clientName } from "./model";
import type { BqMeta } from "./state";
import type { Desk } from "./useBq";

/**
 * The sales desk's side of an accepted quotation (broker only): the
 * action that puts the accepted option on "Bind and issue", and the
 * undo that takes it off. Shared by the staff accept (Detail.tsx) and
 * the client's own accept (broker-portal), so both reach the producer
 * the same way. `viaClient` names the client who accepted; the CRM
 * lets that one action through for the client's own seat only.
 */
export function deskOf(qt: Quotation, o: Quotation["options"][number],
  meta: BqMeta, by: string, on: string, viaClient?: string): Desk {
  const t = totals(qt).find((x) => x.optionId === o.id)!;
  const motor = qt.risk.line === "motor";
  const base = { oppId: meta.oppId, crmOppId: meta.crmOppId ?? null,
    quoteId: qt.id, by, on,
    ...(viaClient === undefined ? {} : { viaClient }) };
  return { accept: { type: "broker-desk-accept", ...base,
    clientName: clientName(qt.clientRef).replace(" (prospect)", ""),
    offerType: motor ? "motor-comprehensive" : "medical-individual",
    offerLabel: motor ? "Motor" : "Medical", insurerName: o.insurerName,
    planName: o.product, premiumFils: Number(t.premium + t.addOns),
    feeFils: Number(qt.brokerFee), validUntil: qt.validUntil ?? on },
  undo: { type: "broker-desk-unaccept", ...base } };
}
