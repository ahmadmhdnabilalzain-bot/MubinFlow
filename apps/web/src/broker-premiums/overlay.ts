import type { Fils } from "@payroll/engine";
import type { BrokerBook, Instalment } from "./source";
import type { BkPrem } from "./state";
import { booksOf, premiumStateOf, withEndorsed } from "./world";

/**
 * The broker book as it stands after the story's own payments: each
 * paid payment link (a back-office payment or a client paying in the
 * app, both simulated) becomes a payment on its invoice, the invoice's
 * status follows (`paid`, `part-paid`), and an instalment plan set up
 * in the story is added with its paid instalments marked. Pure; a
 * story with no paid link and no plan returns the book itself, so
 * every reader of the data set stays exactly as it was.
 *
 * It is the one door through which the client's app, Client 360 and
 * "Send app invite" see a payment made in the demo.
 */
export function withReceipts(base: BrokerBook, s: BkPrem): BrokerBook {
  const book = withEndorsed(base, s);
  if (s.links.every((l) => l.paidOn === null) && s.plans.length === 0) {
    return book;
  }
  const b = booksOf(base, s);
  const touched = new Set([...b.receipts.map((r) => r.invoiceId),
    ...s.plans.map((p) => p.invoiceId)]);
  const clientOf = new Map(book.invoices.map((i) => [i.id, i.clientId]));
  const payments = [...book.payments, ...b.receipts.map((r) => ({
    id: r.no, invoiceId: r.invoiceId, clientId: clientOf.get(r.invoiceId)
      ?? "", at: `${r.on}T09:00`, amountFils: r.amount as Fils,
    method: r.method as BrokerBook["payments"][number]["method"],
    ...(r.linkId === null ? {} : { paymentLinkId: r.linkId }) }))];
  const view = new Map(b.invoices.map((v) => [v.inv.id, v]));
  const invoices = book.invoices.map((i) => {
    const v = view.get(i.id);
    return touched.has(i.id) && v !== undefined
      ? { ...i, status: premiumStateOf(b, v, s) } : i;
  });
  const receiptOf = (id: string, n: number): string | undefined =>
    b.receipts.find((r) => r.invoiceId === id && r.instalmentN === n)?.no;
  const plans = b.invoices.flatMap((v) => {
    if (v.plan === null || !touched.has(v.inv.id)) return [];
    const mark = (x: Instalment): Instalment => {
      const no = receiptOf(v.inv.id, x.n);
      return no === undefined || x.paymentId !== undefined ? x
        : { ...x, paymentId: no };
    };
    return [{ id: v.plan.id, invoiceId: v.inv.id,
      clientId: v.inv.clientId,
      instalments: v.plan.instalments.map((x) => mark({ n: x.n,
        dueOn: x.dueOn, amountFils: x.amountFils,
        ...(x.paymentId === undefined ? {} : { paymentId: x.paymentId }) })) }];
  });
  const kept = book.instalmentPlans.filter((p) =>
    !plans.some((q) => q.invoiceId === p.invoiceId));
  return { ...book, payments, invoices,
    instalmentPlans: [...kept, ...plans] };
}
