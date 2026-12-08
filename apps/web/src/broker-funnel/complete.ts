import { demoProvider } from "../broker-premiums/provider";
import { fils } from "@payroll/engine";
import type { Card } from "./price";
import { figuresOf } from "./price";
import type { Journey, PayMethod } from "./types";

/**
 * The numbers a paid journey gets (pure): policy, invoice, receipt and
 * certificate numbers, from how many journeys were paid before it. The
 * policy number is written like the existing clients' ones: the
 * insurer's code, the year, five digits and an M for motor
 * ("OFQ-2026-90001M"). The online sales count from 90001, a range the
 * data set's own policies never reach, so no number is used twice.
 */
const ONLINE_FROM = 90000;
const pad = (n: number): string => String(ONLINE_FROM + n).padStart(5, "0");

/** The code each demo insurer's policy numbers start with. */
const CODE: Record<string, string> = { "ins-najma": "NJM",
  "ins-wahat": "WHT", "ins-sadaf": "SDF", "ins-ofuq": "OFQ",
  "ins-hayat": "HYT", "ins-mizan": "MZN" };

export const policyNoOf = (seq: number, year: string,
  insurerId = ""): string => `${CODE[insurerId] ?? "DMO"}-${year}-` +
  `${pad(seq)}M`;

/** "INV-2026-90001M": the invoice number is the policy number without
 * its insurer code (or the desk's own "PN-" first part). */
export const invoiceNoOf = (policyNo: string): string =>
  `INV-${policyNo.replace(/^[A-Z]+-/, "")}`;

export const paidCount = (js: readonly Journey[]): number =>
  js.filter((j) => j.status === "paid").length;

/** The payment link of a journey that chose to pay later. */
export function linkFor(j: Journey, total: number, seq: number): string {
  return demoProvider.create({ n: seq, invoiceNo: invoiceNoOf(
    policyNoOf(seq, "0000")), amount: fils(BigInt(total)) }).url;
}

/** The journey after the visitor paid (Demo: nothing is charged). */
export function paid(j: Journey, all: readonly Journey[], c: Card,
  method: PayMethod, today: string, clientId: string): Journey {
  const seq = paidCount(all) + 1;
  const f = figuresOf(c);
  const policyNo = policyNoOf(seq, today.slice(0, 4), c.insurerId);
  return { ...j, step: "done", status: "paid", payMethod: method,
    paidOn: today, netFils: f.net, vatFils: f.vat, totalFils: f.total,
    insurerName: c.insurerName, clientId, policyNo,
    invoiceNo: invoiceNoOf(policyNo),
    receiptNo: `RCT-${today.slice(0, 4)}-${pad(seq)}`,
    certificateNo: `CERT-${today.slice(0, 4)}-${pad(seq)}` };
}
