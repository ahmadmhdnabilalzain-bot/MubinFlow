import { fils } from "@payroll/engine";
import type { PdfCell, PdfDoc } from "../pdf";
import type { PropertyPolicy } from "./policy";
import { aedText, locationTotal, placeOf } from "./view";
import { ACTIVITY_NAME, BUILDING_NAME, CONSTRUCTION_NAME, COVER_NAME, W }
  from "./words";

/**
 * The papers behind "Policy schedule" and "Certificate" of a company
 * property policy: plain sample pages made with the official PDF path
 * (src/pdf), marked SAMPLE and Demo. None is a real policy wording or
 * a certificate of insurance; they only show the policy's own facts.
 */
const money = (f: bigint): PdfCell => ({ fils: fils(f) });

const common = (p: PropertyPolicy) => ({ label: "Document",
  reference: p.policyNo, generatedOn: p.issuedOn,
  meta: [["Policy number", p.policyNo], ["Insured", p.clientName],
    ["Insurer", p.insurerName], ["From", p.start], ["To", p.end]] as
    [string, PdfCell][] });

/** The policy schedule: the locations, the sums, the covers, the
 * deductibles and the exclusions. */
export function scheduleDoc(p: PropertyPolicy): PdfDoc {
  return { kind: "report", ...common(p),
    title: `Property policy schedule: ${p.clientName}`,
    subtitle: W.sample,
    sections: [
      { paragraphs: [`${W.sample}. ${W.demoPdf}`],
        kvs: [["Business", `${ACTIVITY_NAME[p.activity]}: ${p.detail}`],
          ["Net premium", money(p.netFils)], ["VAT 5%", money(p.vatFils)],
          ["Total", money(p.totalFils)]] },
      { heading: "Locations and sums insured", table: {
        columns: ["Location", "Building", "Construction",
          "Sum insured"],
        rows: p.locations.map((l): PdfCell[] => [
          placeOf(l),
          BUILDING_NAME[l.building], CONSTRUCTION_NAME[l.construction],
          money(locationTotal(l))]) } },
      { heading: "Covers", table: {
        columns: ["Cover", "Basis", "Premium"],
        rows: p.lines.map((x): PdfCell[] => [COVER_NAME[x.code],
          money(x.basisFils), money(x.premiumFils)]) } },
      { heading: "Deductibles", table: { columns: ["Item", "Terms"],
        rows: p.deductibles.map((d): PdfCell[] => [d.label, d.text]) } },
      { heading: "Sub-limits", table: { columns: ["Item", "Terms"],
        rows: p.subLimits.map((d): PdfCell[] => [d.label, d.text]) } },
      { heading: "Exclusions",
        paragraphs: p.exclusions.map((e) => `- ${e}`) }] };
}

/** The certificate: who is insured, where, and for how long. */
export function certificateDoc(p: PropertyPolicy): PdfDoc {
  return { kind: "statement", ...common(p),
    title: `Property insurance certificate: ${p.clientName}`,
    subtitle: W.sample, label: "Certificate",
    sections: [{ paragraphs: [`${W.sample}. ${W.demoPdf}`,
      `${p.insurerName} insures the locations below from ${p.start} ` +
      `to ${p.end}, as shown in the policy schedule.`],
    table: { columns: ["Location", "Sum insured"],
      rows: p.locations.map((l): PdfCell[] => [
        placeOf(l),
        money(locationTotal(l))]) } },
    { kvs: [["Total sum insured", aedText(fils(p.locations.reduce(
      (t, l) => t + locationTotal(l), 0n)))]] }] };
}
