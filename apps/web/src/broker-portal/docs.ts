import { formatDate } from "../i18n/format";
import type { PdfCell, PdfDoc } from "../pdf/types";
import type {
  ClientScope, PortalDocument, PortalPayment, PortalPolicy,
} from "./scope";
import { METHOD_WORD } from "./words";

/**
 * The file behind "Download": a plain sample page, marked SAMPLE, made
 * with the pdf module. It carries the document's own title and the
 * policy it belongs to; it never carries a premium split, commission or
 * anything about staff.
 */
const LABEL: Partial<Record<PortalDocument["kind"], string>> = {
  certificate: "Certificate", policy_schedule: "Policy schedule",
  emirates_id: "Emirates ID", licence: "Driving licence",
  registration_card: "Vehicle registration card" };

const plain = (iso: string): string => formatDate(iso, "en");

/** The reference a file carries: the policy's own number for a policy
 * paper (never the record id), else the paper's number. */
const referenceOf = (d: PortalDocument, pol: PortalPolicy | undefined)
  : string => pol ? `${d.kind === "certificate" ? "CERT" : "SCH"}-${pol
    .policyNo}` : `PAPER-${d.id.replace(/^doc-/, "")}`;

/** The file name: the kind of paper and the policy number, no record id. */
export const docFileName = (d: PortalDocument, sc: ClientScope): string => {
  const pol = sc.policies.find((x) => x.id === d.policyId);
  const kind = (LABEL[d.kind] ?? "paper").toLowerCase().replace(/ /g, "-");
  return `${[kind, pol?.policyNo.toLowerCase()].filter((w) =>
    w !== undefined).join("-")}.sample.pdf`;
};

/** The motor certificate's vehicle lines: make and model, plate, and the
 * insured value when the cover is comprehensive. */
const vehicleKvs = (pol: PortalPolicy): [string, PdfCell][] =>
  pol.line !== "motor" ? [] : pol.vehicles.flatMap((v) => [
    ["Vehicle", `${v.label}, ${v.year}`] as [string, PdfCell],
    ["Plate", v.plate] as [string, PdfCell],
    ...(pol.kind === "motor_comprehensive"
      ? [["Insured value", { fils: pol.sumInsuredFils }] as [string, PdfCell]]
      : [])]);

export function sampleDoc(d: PortalDocument, sc: ClientScope): PdfDoc {
  const pol = sc.policies.find((x) => x.id === d.policyId);
  const kvs: [string, PdfCell][] = [["Holder", d.holder],
    ...(pol ? [["Policy number", pol.policyNo] as [string, PdfCell],
      ["Insurer", pol.insurerName] as [string, PdfCell]] : []),
    ...(pol && d.kind === "certificate" ? vehicleKvs(pol) : []),
    ...(d.issuedOn ? [["Issued", plain(d.issuedOn)] as [string, PdfCell]]
      : []),
    ...(d.expiresOn ? [["Valid until", plain(d.expiresOn)] as
      [string, PdfCell]] : [])];
  return {
    kind: "report", title: d.title, subtitle: "SAMPLE - fictional",
    label: LABEL[d.kind] ?? "Paper", reference: referenceOf(d, pol),
    generatedOn: sc.today,
    sections: [{ paragraphs: [
      "SAMPLE - fictional. This page stands in for the real document in "
      + "the demo."], kvs }],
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
      ["Paid on", plain(p.at.slice(0, 10))], ["Method", METHOD_WORD[p.method]],
      ["Amount", { fils: p.amountFils }]] }],
  };
}
