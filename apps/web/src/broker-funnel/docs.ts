import { words } from "../broker-docread/dates";
import { addDays } from "./days";
import { fils } from "@payroll/engine";
import type { PdfDoc } from "../pdf";
import type { Journey } from "./types";
import { addYears } from "./validate";

/**
 * The SAMPLE certificate and receipt a visitor downloads after paying.
 * Both are fictional and say so; neither is an insurer's document, and
 * neither makes a claim about cover beyond the schedule.
 */
const SAMPLE = "SAMPLE - fictional";
const aed = (n: number) => ({ fils: fils(BigInt(n)) });

export function certificateDoc(j: Journey): PdfDoc {
  const from = j.paidOn ?? "";
  const cover = j.choice?.cover === "third_party" ? "Third party"
    : "Comprehensive";
  return { kind: "statement", label: "Certificate",
    reference: j.certificateNo ?? j.id,
    title: `Insurance certificate - ${SAMPLE}`,
    subtitle: "A sample document for the demo. It is not a certificate " +
      "of insurance.",
    meta: [["Certificate", j.certificateNo ?? "-"],
      ["Policy number", j.policyNo ?? "-"], ["Insured", j.about.name],
      ["Car", `${j.car.year} ${j.car.make} ${j.car.model}`],
      ["Cover", cover], ["Insurer", j.insurerName],
      ["Period from", from === "" ? "-" : words(from)],
      ["Period to", from === "" ? "-"
        : words(addDays(addYears(from, 1), -1))]],
    sections: [{ heading: "About this document", paragraphs: [
      `${SAMPLE}. Demo: bought through the sample online quote. No ` +
        "insurer system was called and nothing was charged.",
      "The policy schedule decides what is covered."] }] };
}

export function receiptDoc(j: Journey): PdfDoc {
  return { kind: "statement", label: "Receipt",
    reference: j.receiptNo ?? j.id, title: `Receipt - ${SAMPLE}`,
    subtitle: "Demo: nothing was charged. This is a sample receipt.",
    meta: [["Receipt", j.receiptNo ?? "-"],
      ["Invoice", j.invoiceNo ?? "-"],
      ["Paid on", j.paidOn === null ? "-" : words(j.paidOn)],
      ["Received from", j.about.name], ["Method", "Card (Demo)"]],
    sections: [{ heading: "The payment", table: {
      columns: ["Line", "Amount"], money: [1],
      rows: [["Premium", aed(j.netFils)], ["VAT at 5%", aed(j.vatFils)]],
      total: ["Total", aed(j.totalFils)] } }] };
}
