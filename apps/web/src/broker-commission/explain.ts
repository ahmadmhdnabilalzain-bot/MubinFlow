import { fils } from "@payroll/engine";
import { count, money, text, type Explanation }
  from "../components/explain/types";
import { lineCountWord } from "./counts";
import {
  EXCEPTION_WORD, LINE_WORD, rateText, type BrokerageInvoice,
  type PayeeStatement, type StatementCheck,
} from "./model";
import { BROKER_VAT_BPS, type ExpectedCommission, type Insurer }
  from "./source";

/**
 * "Why this figure" for every figure the module shows: its inputs, the
 * rule in plain words and the working line by line. Sample data and
 * sample rates; no claim about any insurer's real terms.
 */
const SCOPE = "Demo data: sample insurers and sample rates";
const rule = (t: string) => ({ text: t, status: "convention" as const,
  statusLabel: null, citation: null });

export function expectedWhy(x: ExpectedCommission, insurer: Insurer)
  : Explanation {
  return { id: `broker-com:expected:${x.id}`,
    title: "Commission we expect", subject: `${x.policyNo}, ${insurer.name}`,
    summary: `The net premium times ${insurer.name}'s rate for this line ` +
      "of cover, worked out to the fils.",
    result: { label: "Commission expected", value: money(x.expectedFils) },
    inputs: [
      { label: "Net premium the rate applies to",
        value: money(x.basisFils), from: "The policy record" },
      { label: "Rate on file", value: text(rateText(x.rateBps)),
        from: `${insurer.name}, rate card` },
      { label: "Kind of line", value: text(LINE_WORD[x.kind]),
        from: "The policy record" }],
    rules: [rule("Commission is the net premium times the insurer's " +
      "rate, rounded half up to the fils."),
    rule("A cancellation gives back the commission on the days no " +
      "longer in force.")],
    steps: [
      { text: "Net premium", value: money(x.basisFils) },
      { text: `Rate ${rateText(x.rateBps)}`, value: text(rateText(
        x.rateBps)) },
      { text: "Commission expected", value: money(x.expectedFils) }],
    notComputed: ["VAT on the commission (shown on the income page)."],
    scope: SCOPE };
}

export function differenceWhy(c: StatementCheck): Explanation {
  const gaps = c.exceptions.map((e) => ({ text: `${EXCEPTION_WORD[e.kind]}: ` +
    e.policyNo, value: money(e.difference) }));
  const rounding = fils(c.difference - c.exceptions.reduce(
    (n, e) => n + e.difference, 0n));
  return { id: `broker-com:difference:${c.statement.id}`,
    title: "Expected against received", subject: c.insurer.name,
    summary: "What the insurer owes us for the month, less what its " +
      "statement paid. A gap is a line to resolve.",
    result: { label: "Difference", value: money(c.difference) },
    inputs: [
      { label: "Lines on the statement", value: count(
        c.statement.lines.length, lineCountWord(c.statement.lines.length)),
      from: "The insurer's statement" },
      { label: "Lines we expected", value: count(c.result.rows.length -
        c.exceptions.filter((e) => e.kind === "not_in_book").length,
      "lines"), from: "Our policy records" }],
    rules: [rule("A line matches when its policy number agrees and the " +
      "amount agrees to within 5 fils."),
    rule("Any other line is an exception. Sign-off waits until each " +
      "exception has a step.")],
    steps: [
      { text: "Commission we expect", value: money(c.expected),
        op: "add" },
      { text: "Less: commission the statement paid", value: money(
        c.received), op: "less" },
      { text: "Difference", value: money(c.difference), op: "total" },
      ...gaps, ...(rounding === 0n ? [] : [{ text: "Rounding on " +
        "matched lines", value: money(rounding) }])],
    notComputed: [], scope: SCOPE };
}

export function payeeWhy(p: PayeeStatement, label: string): Explanation {
  return { id: `broker-com:payee:${p.payee}`,
    title: "Commission paid to this payee", subject: label,
    summary: "The shares of every line an insurer paid on this payee's " +
      "policies, added up. The agency takes what is left after the " +
      "producer and the account handler, so each line adds up to the fils.",
    result: { label: "Total", value: money(p.total) },
    inputs: [{ label: "Lines", value: count(p.lines.length,
      lineCountWord(p.lines.length)),
    from: "The insurers' October statements" }],
    rules: [rule("Each line is split by the shares on file: the " +
      "producer, the account handler, and the agency for the rest.")],
    steps: [...p.lines.map((l) => ({ text: `${l.policyNo}, ` +
      `${LINE_WORD[l.kind]}`, value: money(l.share), op: "add" as const })),
    { text: "Total", value: money(p.total), op: "total" as const }],
    notComputed: ["Nothing is paid here; the statement records what is " +
      "owed."], scope: SCOPE };
}

export function vatWhy(i: BrokerageInvoice): Explanation {
  return { id: `broker-com:vat:${i.no}`, title: "VAT on brokerage",
    subject: `${i.no}, ${i.insurer.name}`,
    summary: "5% VAT on the commission the broker invoices to the insurer.",
    result: { label: "Invoice total", value: money(i.total) },
    inputs: [
      { label: "Commission, net of VAT", value: money(i.net),
        from: "Expected commission, October" },
      { label: "VAT rate", value: text(`${Number(BROKER_VAT_BPS) / 100}%`),
        from: "Standard rate used by the demo" }],
    rules: [rule("VAT is the net amount times 5%, rounded half up to " +
      "the fils.")],
    steps: [
      { text: "Commission, net of VAT", value: money(i.net), op: "add" },
      { text: "VAT at 5%", value: money(i.vat), op: "add" },
      { text: "Invoice total", value: money(i.total), op: "total" }],
    notComputed: ["The broker's own VAT return."],
    scope: SCOPE };
}
