import type { PdfDoc } from "../pdf/types";
import type { ClientScope, PortalDocument, PortalPayment } from "./scope";
import { METHOD_WORD } from "./words";

/**
 * The file behind "Download": a plain sample page, marked SAMPLE, made
 * with the pdf module. It carries the document's own title and the
 * policy it belongs to; it never carries a premium split, commission or
 * anything about staff.
 */
export function sampleDoc(d: PortalDocument, sc: ClientScope): PdfDoc {
  const pol = sc.policies.find((x) => x.id === d.policyId);
  return {
    kind: "report", title: d.title, subtitle: "SAMPLE - fictional",
    label: d.kind === "certificate" ? "Certificate" : "Document",
    reference: d.fileName.replace(/\.sample\.pdf$/, "").toUpperCase(),
    generatedOn: sc.today,
    sections: [{ paragraphs: [
      "SAMPLE - fictional. This page stands in for the real document in "
      + "the demo.",
      ...(pol ? [`Policy ${pol.policyNo}, ${pol.insurerName}.`] : [])],
    kvs: [["Holder", sc.headName], ...(d.issuedOn
      ? [["Issued", d.issuedOn] as [string, string]] : []),
    ...(d.expiresOn ? [["Valid until", d.expiresOn] as [string, string]]
      : [])] }],
  };
}

/** The receipt number of a payment: the books' own receipt number when
 * the payment was made in the demo (`RC-L-0001`), else the payment's
 * number written as a receipt. A receipt the public quote journey
 * made (`RCT-F0001`) keeps its own number. */
export const receiptNo = (p: PortalPayment): string =>
  /^RCT?-/.test(p.id) ? p.id : `RC-${p.id.replace(/^pay-/, "")
    .toUpperCase()}`;

/** The file behind "Receipt": a plain sample page for one paid row.
 * Only what the client paid; never a premium split or commission. */
export function receiptDoc(p: PortalPayment, sc: ClientScope): PdfDoc {
  return {
    kind: "report", label: "Receipt",
    title: `Receipt ${receiptNo(p)}`,
    subtitle: "SAMPLE - fictional", reference: receiptNo(p),
    generatedOn: sc.today,
    sections: [{ paragraphs: [
      "SAMPLE - fictional. Demo: nothing was charged."],
    kvs: [["Received from", sc.headName], ["Invoice", p.invoiceNo],
      ["Paid on", p.at.slice(0, 10)], ["Method", METHOD_WORD[p.method]],
      ["Amount", { fils: p.amountFils }]] }],
  };
}
