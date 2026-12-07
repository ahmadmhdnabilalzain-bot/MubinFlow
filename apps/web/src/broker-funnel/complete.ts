import { demoProvider } from "../broker-premiums/provider";
import { fils } from "@payroll/engine";
import type { Card } from "./price";
import { figuresOf } from "./price";
import type { Journey, PayMethod } from "./types";

/**
 * The numbers a paid journey gets (pure): policy, invoice, receipt and
 * certificate numbers, from how many journeys were paid before it. The
 * Demo's numbers end in a letter F so they never meet the desk's own
 * (PN-MOT-2026-0001) or the data set's.
 */
const pad = (n: number): string => String(n).padStart(4, "0");

export const policyNoOf = (seq: number, year: string): string =>
  `PN-MOT-${year}-F${pad(seq)}`;

/** "INV-MOT-2026-F0001": the premium book makes the same from a policy
 * number (it drops the first three letters). */
export const invoiceNoOf = (policyNo: string): string =>
  `INV-${policyNo.slice(3)}`;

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
  const policyNo = policyNoOf(seq, today.slice(0, 4));
  return { ...j, step: "done", status: "paid", payMethod: method,
    paidOn: today, netFils: f.net, vatFils: f.vat, totalFils: f.total,
    insurerName: c.insurerName, clientId, policyNo,
    invoiceNo: invoiceNoOf(policyNo), receiptNo: `RCT-F${pad(seq)}`,
    certificateNo: `CERT-F${pad(seq)}` };
}
