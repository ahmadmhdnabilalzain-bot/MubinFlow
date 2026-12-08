import { quoteTotals } from "@payroll/engine/crm";
import type { CrmOpportunity, CrmQuote } from "../api/contract";
import type { World } from "./model";

/**
 * Binding and issue (W3): the pure rules. An accepted quotation is
 * placed with an insurer (bound), the policy number is issued, and when
 * the premium is paid the insurance certificate and the invoice are
 * made. Money is whole fils; nothing here reads a clock or posts a
 * journal (W9b posts; it reads the placement). Demo: the placement is
 * recorded here, no insurer system is called.
 */

export interface Placement {
  id: string;
  oppId: string;
  quoteId: string;
  /** F0b insurer id the risk was placed with. */
  insurerId: string;
  placedOn: string;
  placedBy: string;
  /** The insurer's reply (a cover note), a separate simulated step. */
  confirmedOn: string | null;
  policyNo: string | null;
  issuedOn: string | null;
  issuedBy: string | null;
  paidOn: string | null;
  invoiceNo: string | null;
  certificateNo: string | null;
  /** Premium and fee with VAT, in fils, as quoted. */
  totalFils: number;
  /** The same split into net and VAT (fils), for the premium invoice
   * the premium book raises when the policy is issued. */
  netFils?: number;
  vatFils?: number;
  /** The opportunity's cover and company, for the premium book. */
  offerType?: string;
  companyId?: string | null;
}

/** BROKER-STATES: placing (sent to the insurer, not accepted by it),
 * cover-confirmed (the insurer replied), issued (policy number). The
 * premium is its own state (paidOn), never a placement state. */
export type Step = "placing" | "cover-confirmed" | "issued";

export const stepOf = (p: Placement): Step =>
  p.policyNo !== null ? "issued"
    : p.confirmedOn !== null ? "cover-confirmed" : "placing";

/** Pending work by seat (the Homes list it): the producer places,
 * asks for and records the insurer's cover note and issues; back
 * office waits for an issued policy's premium. */
export function waitingFor(ready: number, placed: readonly Placement[]):
  { employee: number; finance_officer: number } {
  return { employee: ready + placed.filter((x) =>
    stepOf(x) !== "issued").length,
  finance_officer: placed.filter((x) => stepOf(x) === "issued" &&
    x.paidOn === null).length };
}

/** Stages an opportunity may be placed from. */
export const PLACE_FROM = ["quote-comparison", "binding"] as const;

/** The accepted quotation of an opportunity: the newest one. */
export function acceptedQuote(w: World, oppId: string):
  CrmQuote | undefined {
  return w.quotes.filter((q) => q.oppId === oppId &&
    (q.state === "accepted" || q.state === "converted"))
    .sort((a, b) => b.current.n - a.current.n)[0];
}

/** Opportunities ready to place: an accepted quotation, not yet placed,
 * in quote comparison or binding. */
export function readyToPlace(w: World, placed: readonly Placement[]):
  { opp: CrmOpportunity; quote: CrmQuote }[] {
  const done = new Set(placed.map((p) => p.oppId));
  const out: { opp: CrmOpportunity; quote: CrmQuote }[] = [];
  for (const opp of w.opps) {
    if (done.has(opp.id) || !(PLACE_FROM as readonly string[])
      .includes(opp.stage)) continue;
    const quote = acceptedQuote(w, opp.id);
    if (quote !== undefined) out.push({ opp, quote });
  }
  return out;
}

/** The quotation total (fils), VAT on the sum at the template's rate. */
export function quoteTotalFils(q: CrmQuote, vatPercent: number): number {
  return quoteSplitFils(q, vatPercent).total;
}

/** Net, VAT and total (fils) of a quotation, from the engine. */
export function quoteSplitFils(q: CrmQuote, vatPercent: number):
  { net: number; vat: number; total: number } {
  const t = quoteTotals(q.current.lines.map((l) => ({ id: l.id,
    qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })),
  vatPercent);
  return { net: t.net, vat: t.vat, total: t.total };
}

const LINE_CODE: Readonly<Record<string, string>> = {
  "motor-comprehensive": "MOT", "motor-third-party": "MTP",
  "medical-individual": "MED", "medical-family": "MFA",
  "medical-group": "MGR", home: "HOM",
  "property-office": "PRO", "property-factory": "PRF",
};

const pad = (n: number, w: number): string => String(n).padStart(w, "0");

/** "PN-MOT-2026-0001": the demo's policy number (fictional). */
export const policyNumber = (offerType: string, on: string, seq: number):
  string => `PN-${LINE_CODE[offerType] ?? "GEN"}-${on.slice(0, 4)}-${
  pad(seq, 4)}`;
export const invoiceNumber = (seq: number): string => `INV-${pad(seq, 4)}`;
export const certificateNumber = (seq: number): string =>
  `CERT-${pad(seq, 4)}`;

/** The insurer a quotation line names, "Name: plan" (broker-seed). */
export function insurerOfQuote(q: CrmQuote,
  names: readonly { id: string; name: string }[]): string | undefined {
  const d = q.current.lines[0]?.description ?? "";
  return names.find((n) => d.startsWith(`${n.name}:`))?.id;
}
