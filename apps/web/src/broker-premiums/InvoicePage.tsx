import type { ReactNode } from "react";
import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { BookRefusal } from "../broker-book/Refusal";
import { useAllBooks } from "./hooks";
import { Related } from "../broker-links/Related";
import { relatedOfInvoice } from "../broker-links/model";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { KeyValues, Page, PageHead, StatusPill } from "../ui/templates";
import { LINK_METHODS, PROVIDER_NAME, demoProvider, type LinkMethod }
  from "./provider";
import { MAX_INSTALMENTS } from "./state";
import { TONE, WORD, useNames } from "./View";
import s from "./bkprem.module.css";
import { premiumStateOf, type InvoiceView, type PlanView } from
  "./world";

const METHOD_KEY = { card: "bkPrem.payCard", wallet: "bkPrem.payWallet",
  instalment: "bkPrem.payInstalment" } as const;

const safeDecode = (x: string): string => {
  try { return decodeURIComponent(x); } catch { return x; }
};

/** One invoice: its figures, a Demo payment link, its plan, receipts. */
export function InvoicePage(p: { id: string }) {
  const { t, lang } = useLocale();
  const { state } = useDemo();
  const { b, client, policy } = useNames();
  const all = useAllBooks();
  // The route takes the record id (inv-0090) or the printed invoice
  // number (INV-2026-00090), so a copied number opens the invoice.
  const key = safeDecode(p.id).trim().toLowerCase();
  const v = b.invoices.find((x) => x.inv.id.toLowerCase() === key
    || x.inv.invoiceNo.toLowerCase() === key);
  const crumbs = [{ label: t("bkPrem.title"), href: "#/bkprem/premiums" }];
  if (v === undefined) {
<<<<<<< HEAD
    // In another salesperson's book: the one refusal page (OB2).
    const other = all.invoices.find((x) => x.inv.id.toLowerCase() === key
      || x.inv.invoiceNo.toLowerCase() === key);
    if (other !== undefined) {
      return <BookRefusal thing="invoice" clientId={other.inv.clientId}
        back={{ label: t("bkPrem.title"), href: "#/bkprem/premiums" }} />;
    }
    return <PageHead title={t("bkPrem.notFound")} crumbs={crumbs} />;
=======
    return <Page><PageHead title={t("bkPrem.notFound")} crumbs={crumbs} />
    </Page>;
>>>>>>> origin/claude/broker-int
  }
  const { inv } = v;
  const st = premiumStateOf(b, v, state.bkPrem);
  const date = (d: string): string => formatDate(d, lang);
  return (
    <Page>
      <PageHead title={inv.invoiceNo} crumbs={crumbs}
        state={{ word: t(WORD[st] as "bkPrem.stPaid"),
          tone: st === "paid" ? "success" : st === "overdue"
            ? "danger" : "neutral" }}
        lede={`${client.get(inv.clientId) ?? ""}, ${policy.get(
          inv.policyId ?? "") ?? ""}`} />
      <Card><KeyValues items={[
        { label: t("bkPrem.colStatus"), value: <StatusPill tone={TONE[st]}>
          {t(WORD[st] as "bkPrem.stPaid")}</StatusPill> },
        { label: t("bkPrem.colTotal"), value:
          <Money value={inv.totalFils} /> },
        { label: t("bkPrem.colPaid"), value: <Money value={v.paid} /> },
        { label: t("bkPrem.colOwed"), value: <Money value={v.owed} /> },
        { label: t("bkPrem.colDue"), value: date(inv.dueOn) },
      ]} /></Card>
      {v.owed > 0n ? <LinkCard v={v} /> : null}
      <PlanCard v={v} />
      <Receipts id={inv.id} />
      <Related groups={relatedOfInvoice(b.book, inv.id)} />
    </Page>
  );
}

function useStamp() {
  const { state } = useDemo();
  const mc = useMakerChecker();
  return { by: mc.makerId, role: state.role, on: "2026-10-27" };
}

function LinkCard({ v }: { v: InvoiceView }) {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const stamp = useStamp();
  const links = state.bkPrem.links.filter((l) => l.invoiceId === v.inv.id);
  const next = v.plan?.instalments.find((i) => !i.paid) ?? null;
  const amount = next === null ? v.owed : next.amountFils;
  const instalmentN = next === null ? null : next.n;
  const open = links.find((l) => l.paidOn === null && l.instalmentN ===
    instalmentN);
  const make = (): void => {
    const offer = demoProvider.create({ n: state.bkPrem.links.length + 1,
      invoiceNo: v.inv.invoiceNo, amount });
    dispatch({ type: "bkprem-link-new", invoiceId: v.inv.id,
      amount: offer.amount, instalmentN, url: offer.url, stamp });
    toast.show(t("bkPrem.linkMade"));
  };
  const pay = (method: LinkMethod): void => {
    if (open === undefined) return;
    const no = `RC-L-${String(state.bkPrem.links.filter((l) =>
      l.paidOn !== null).length + 1).padStart(4, "0")}`;
    dispatch({ type: "bkprem-link-pay", linkId: open.id, method, stamp });
    toast.show(t("bkPrem.receiptRaised", { no }));
  };
  const what = instalmentN === null ? t("bkPrem.linkWhole")
    : t("bkPrem.linkInst", { n: instalmentN });
  const act = (label: string, on: () => void): ReactNode => (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={on}>{label}</button>);
  return (
    <Card><div className={s.stack}>
      <strong>{PROVIDER_NAME}</strong>
      <span className={s.note}>{t("bkPrem.demoNote")}</span>
      <span>{t("bkPrem.linkFor", { what })}: <Money value={fils(amount)}
        size="sm" /></span>
      {open === undefined ? (state.readOnly ? null
        : act(t("bkPrem.makeLink"), make)) : (
        <div className={s.stack}>
          <span className={s.url}>{open.url}</span>
          <span className={s.row}>{t("bkPrem.paidBy")}
            {LINK_METHODS.map((m) => (
              <button key={m} type="button" disabled={state.readOnly}
                className={`${b.btn} ${b.secondary}`}
                aria-label={`${t("bkPrem.recordPaid")}: ${t(METHOD_KEY[m])}`}
                onClick={() => pay(m)}>{t(METHOD_KEY[m])}</button>))}
          </span>
        </div>)}
    </div></Card>
  );
}

function PlanCard({ v }: { v: InvoiceView }) {
  const { t, lang } = useLocale();
  const { state, dispatch } = useDemo();
  const stamp = useStamp();
  const plan: PlanView | null = v.plan;
  const first = v.inv.dueOn > stamp.on ? v.inv.dueOn : stamp.on;
  return (
    <Card><div className={s.stack}>
      <strong>{t("bkPrem.planTitle")}</strong>
      {plan === null ? (v.owed > 0n && !state.readOnly ? (
        <span className={s.row}>
          {[2, 4, MAX_INSTALMENTS].map((n) => (
            <button key={n} type="button" className={`${b.btn} ${
              b.secondary}`} onClick={() => dispatch({
              type: "bkprem-plan-new", invoiceId: v.inv.id, n,
              firstDue: first, base: v.owed, stamp })}>
              {t("bkPrem.planNew", { n })}</button>))}
        </span>) : <span>{t("bkPrem.none")}</span>) : (
        <div className={s.stack}>
          {plan.own ? <span className={s.note}>{t("bkPrem.planOwn")}
          </span> : null}
          {plan.instalments.map((i) => (
            <div key={i.n} className={s.inst}>
              <span>{i.n}. {t("bkPrem.instDue", { date:
                formatDate(i.dueOn, lang) })}</span>
              <Money value={i.amountFils} size="sm" />
              <span>{i.paid ? t("bkPrem.instPaid")
                : t("bkPrem.instOpen")}</span>
            </div>))}
        </div>)}
    </div></Card>
  );
}

function Receipts({ id }: { id: string }) {
  const { t, lang } = useLocale();
  const { b } = useNames();
  const mine = b.receipts.filter((r) => r.invoiceId === id);
  return (
    <Card><div className={s.stack}>
      <strong>{t("bkPrem.receiptsTitle")}</strong>
      {mine.length === 0 ? <span>{t("bkPrem.noReceipts")}</span>
        : mine.map((r) => (
          <div key={r.no} className={s.inst}>
            <span>{r.no}, {formatDate(r.on, lang)}</span>
            <Money value={r.amount} size="sm" />
          </div>))}
    </div></Card>
  );
}
