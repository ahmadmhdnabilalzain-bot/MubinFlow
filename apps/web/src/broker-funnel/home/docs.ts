import { fils } from "@payroll/engine";
import { words } from "../../broker-docread/dates";
import type { PdfDoc } from "../../pdf";
import type { HomeSale } from "./model";
import { insurerName } from "./source";

/**
 * The SAMPLE policy schedule and certificate a buyer downloads after
 * paying. Both are fictional and say so; neither is an insurer's
 * document, and neither promises more than the schedule's words.
 */
const SAMPLE = "SAMPLE - fictional";
const money = (n: number) => ({ fils: fils(BigInt(n)) });

export function scheduleDoc(x: HomeSale, policyNo: string): PdfDoc {
  const d = x.details;
  return { kind: "statement", label: "Schedule", reference: policyNo,
    title: `Home policy schedule - ${SAMPLE}`,
    subtitle: "A sample document for the demo. It is not an insurer's " +
      "policy.",
    meta: [["Policy number", policyNo], ["Insured", x.contact.name],
      ["Insurer", insurerName(x.insurerId)], ["Home", x.address],
      ["Type", `${d.dwelling === "villa" ? "Villa" : "Apartment"}, ` +
        `${d.tenure === "owner" ? "owner" : "tenant"}`],
      ["Period from", words(x.start)], ["Period to", words(x.end)]],
    sections: [
      { heading: "What is covered", table: {
        columns: ["Cover", "Sum insured"], money: [1],
        rows: d.covers.map((c) => [c.label, money(c.sumFils)]) } },
      { heading: "Premium", table: {
        columns: ["Line", "Amount"], money: [1],
        rows: [["Premium", money(x.netFils)],
          ["VAT at 5%", money(x.vatFils)]],
        total: ["Total", money(x.totalFils)] } },
      { heading: "Excess and terms", paragraphs: [...d.excess,
        ...d.terms] },
      { heading: "About this document", paragraphs: [
        `${SAMPLE}. Demo: bought through the sample online quote. No ` +
          "insurer system was called and nothing was charged."] }] };
}

export function certificateDoc(x: HomeSale, policyNo: string): PdfDoc {
  return { kind: "statement", label: "Certificate",
    reference: `CERT-${x.id.slice(-4)}`,
    title: `Home insurance certificate - ${SAMPLE}`,
    subtitle: "A sample document for the demo. It is not a certificate " +
      "of insurance.",
    meta: [["Policy number", policyNo], ["Insured", x.contact.name],
      ["Home", x.address], ["Insurer", insurerName(x.insurerId)],
      ["Period from", words(x.start)], ["Period to", words(x.end)]],
    sections: [{ heading: "About this document", paragraphs: [
      `${SAMPLE}. Demo: no insurer issued this paper.`,
      "The policy schedule decides what is covered."] }] };
}
