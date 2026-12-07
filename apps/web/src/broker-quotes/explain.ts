import { fils } from "@payroll/engine";
import { money, text, type ExplainStep, type Explanation }
  from "../components/explain";
import type { OptionTotals, Quotation, QuoteOption } from "../quotebuilder";

/**
 * "Why this figure" for one option of a quotation: the rating's own
 * lines (they come from the builder's pure logic), then the broker's
 * fee, VAT and the total. Every step that adds up is an add row.
 */
export function explainOption(q: Quotation, o: QuoteOption,
  t: OptionTotals): Explanation {
  const steps: ExplainStep[] = [
    ...o.why.map((w): ExplainStep => ({ text: w })),
    { text: `Premium for ${o.insurerName}, ${o.product}`,
      value: money(t.premium), op: "add" },
    ...(t.addOns === 0n ? [] : [{ text: "Add-ons chosen",
      value: money(t.addOns), op: "add" as const }]),
    ...(t.brokerFee === 0n ? [] : [{ text: "Broker fee",
      value: money(t.brokerFee), op: "add" as const }]),
    { text: "Subtotal", value: money(t.subtotal), op: "total" },
    { text: "VAT at 5% on the premium, add-ons and fee",
      value: money(t.vat), op: "add" },
    { text: "Total to pay", value: money(t.total), op: "total" },
  ];
  return { id: `broker-quote:${q.id}:v${q.version}:${o.id}`,
    title: "Quotation total", subject: `${q.id} v${q.version}, ` +
      `${o.insurerName}`,
    summary: "The insurer's premium and any add-ons, plus the broker's " +
      "fee, plus 5% VAT.",
    result: { label: "Total", value: money(t.total) },
    inputs: [{ label: "Broker fee", value: money(fils(t.brokerFee)),
      from: "Set by the producer on this quotation" },
    { label: "Cover", value: text(o.product),
      from: "Sample insurer panel (demo)" }],
    rules: [{ text: "VAT is 5%, rounded half up to the fil.",
      status: "convention", statusLabel: null, citation: null }],
    steps, notComputed: ["Nothing is bound or paid by a quotation."],
    scope: "Demo: figures come from the sample insurer panel." };
}
