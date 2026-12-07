import type { PdfCell, PdfDoc, PdfSection } from "../pdf";
import { addOnWord } from "./words";
import { tenantConfig } from "../tenant/tenant";
import { totals, type Quotation } from "../quotebuilder";
import { clientName } from "./model";

/**
 * The printable quotation: the broker's details, the options side by
 * side (the recommended one marked), the price lines with VAT and the
 * total, the notes and terms. One document feeds "Download PDF" and the
 * data files beside it. A quotation is an offer to be checked, not a
 * bound cover; it says so.
 */
export function quotationDoc(q: Quotation, today: string): PdfDoc {
  const t = totals(q);
  const col = (i: number): string => {
    const o = q.options[i]!;
    return `${o.insurerName}${o.id === q.recommendedId
      ? " (recommended)" : ""}`;
  };
  const head = ["", ...q.options.map((_, i) => col(i))];
  const per = <T,>(f: (i: number) => T): T[] =>
    q.options.map((_, i) => f(i));
  const cover: PdfSection = { heading: "The options",
    table: { columns: head, rows: [
      ["Cover", ...per((i) => q.options[i]!.product)],
      [q.risk.line === "motor" ? "Excess" : "Deductible",
        ...per((i): PdfCell => ({ fils: q.options[i]!.excess }))],
      ["Add-ons", ...per((i) => {
        const a = q.options[i]!.addOns;
        return a.length === 0 ? "None" : a.map((x) => addOnWord(x.code) +
          (x.included ? " (included)" : "")).join(", ");
      })],
      ...(q.risk.line === "medical" ? [["Benefits", ...per((i) =>
        q.options[i]!.terms.join("; "))] as PdfCell[]] : []),
    ], money: [] } };
  const price: PdfSection = { heading: "The price",
    table: { columns: head, money: per((i) => i + 1),
      rows: [
        ["Premium", ...per((i): PdfCell => ({ fils: t[i]!.premium }))],
        ["Add-ons", ...per((i): PdfCell => ({ fils: t[i]!.addOns }))],
        ["Broker fee", ...per((i): PdfCell => ({ fils: t[i]!.brokerFee }))],
        ["Subtotal", ...per((i): PdfCell => ({ fils: t[i]!.subtotal }))],
        ["VAT at 5%", ...per((i): PdfCell => ({ fils: t[i]!.vat }))],
      ],
      total: ["Total", ...per((i): PdfCell => ({ fils: t[i]!.total }))] } };
  const notes: PdfSection[] = [
    ...(q.notes === "" ? [] : [{ heading: "Notes",
      paragraphs: [q.notes] }]),
    { heading: "Terms", paragraphs: [q.terms === "" ? DEFAULT_TERMS
      : q.terms, "Demo: quotes come from the sample insurer panel."] }];
  return { kind: "report", label: "Quotation",
    landscape: q.options.length > 2,
    title: `Quotation ${q.id}, version ${q.version}`,
    subtitle: `${tenantConfig().identity.name}. Prepared for ` +
      `${clientName(q.clientRef)}.`,
    meta: [["Valid until", q.validUntil ?? "Not issued yet"],
      ["Prepared on", today],
      ["Status", q.status]],
    sections: [cover, price, ...notes] };
}

export const DEFAULT_TERMS = "This quotation is an offer to compare, " +
  "not a cover. Cover starts only when the insurer binds it and the " +
  "premium is paid. Figures are in dirhams and include 5% VAT where shown.";
