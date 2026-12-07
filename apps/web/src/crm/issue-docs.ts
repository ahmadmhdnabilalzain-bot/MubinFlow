import { fils } from "@payroll/engine";
import { addDays, addMonths, quoteTotals } from "@payroll/engine/crm";
import type { CrmQuote } from "../api/contract";
import type { World } from "./model";
import type { PdfCell, PdfDoc } from "../pdf";
import type { Placement } from "./issue-logic";

/**
 * The insurance certificate and the invoice as PDF documents on the
 * tenant letterhead. Both are SAMPLES: fictional, never a real
 * insurer's wording. The certificate says what was placed and when;
 * it makes no claim about cover beyond the quotation, and no claim of
 * any approval. Demo: nothing was sent to an insurer.
 */
const cell = (n: number): PdfCell => ({ fils: fils(BigInt(n)) });
const SAMPLE = "SAMPLE - fictional";

function party(w: World, p: Placement) {
  const opp = w.opps.find((o) => o.id === p.oppId);
  const co = w.companies.find((c) => c.id === opp?.companyId);
  return { opp, client: co?.name ?? opp?.name ?? "" };
}

export function certificateDoc(p: Placement, w: World, insurer: string,
  coverLabel: string): PdfDoc {
  const { client } = party(w, p);
  const from = p.issuedOn ?? p.placedOn;
  return { kind: "statement", label: "Certificate",
    reference: p.certificateNo ?? p.id,
    title: `Insurance certificate - ${SAMPLE}`,
    subtitle: "A sample document for the demo. It is not a certificate " +
      "of insurance.",
    meta: [["Certificate", p.certificateNo ?? "-"],
      ["Policy number", p.policyNo ?? "-"], ["Insured", client],
      ["Cover", coverLabel], ["Placed with", insurer],
      ["Period from", from], ["Period to", addDays(addMonths(from, 12),
        -1)]],
    sections: [{ heading: "Placement", paragraphs: [
      `${SAMPLE}. The broker placed this cover with ${insurer} on ${
        p.placedOn} and issued the policy number on ${from}.`,
      "Premium received on " + (p.paidOn ?? "-") + ". Demo: no insurer " +
        "system was called."] }] };
}

export function invoiceDoc(p: Placement, q: CrmQuote, w: World,
  vatPercent: number, insurer: string): PdfDoc {
  const { client } = party(w, p);
  const t = quoteTotals(q.current.lines.map((l) => ({ id: l.id,
    qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })),
  vatPercent);
  return { kind: "statement", label: "Invoice",
    reference: p.invoiceNo ?? p.id,
    title: `Invoice - ${SAMPLE}`,
    meta: [["Invoice", p.invoiceNo ?? "-"],
      ["Policy number", p.policyNo ?? "-"], ["Client", client],
      ["Insurer", insurer], ["Paid on", p.paidOn ?? "-"]],
    sections: [{ heading: "Lines", table: {
      columns: ["No", "Description", "Amount"],
      rows: q.current.lines.map((l, i) => [String(i + 1), l.description,
        cell(t.lines[i]!.net)]),
      align: ["start", "start", "end"], money: [2] } },
    { kvs: [["Subtotal", cell(t.subtotal)],
      [`VAT ${vatPercent}%`, cell(t.vat)], ["Total", cell(t.total)]] },
    { paragraphs: [`${SAMPLE}. Demo: payment was simulated ("card, ` +
      `wallet or instalments").`] }] };
}
