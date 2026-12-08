import { useEffect } from "react";
import { fils } from "@payroll/engine";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { Outside } from "../shell/Outside";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import type { ViewProps } from "../views";
import { Cash } from "./Cash";
import { InvoicePage } from "./InvoicePage";
import { useBooks, useHeldPremium } from "./hooks";
import s from "./bkprem.module.css";
import { premiumStateOf, type InvoiceView, type PastDue,
  type PremiumState } from "./world";

/**
 * `#/bkprem/premiums`: every premium invoice. `#/bkprem/past-due`: what
 * is late. `#/bkprem/invoice/<id>`: one invoice (payment link, plan,
 * receipts). `#/bkprem/cash`: cash flow by line. Broker sector only;
 * the IT seat sees no money, so it is refused.
 */
export function BkPremView(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  const allowed = state.role !== "it";
  useEffect(() => {
    if (page === undefined && allowed) navigate("bkprem", "premiums");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "premiums": return <Premiums />;
    case "past-due": return <PastDueList />;
    case "cash": return <Cash />;
    case "invoice": return <InvoicePage id={id ?? ""} />;
    default: return <Outside />;
  }
}

const href = (id: string): string => `#/bkprem/invoice/${id}`;

export function useNames() {
  const b = useBooks();
  const client = new Map(b.book.clients.map((c) => [c.id, c.name]));
  const policy = new Map(b.book.policies.map((x) => [x.id, x.policyNo]));
  return { b, client, policy };
}

export const TONE: Record<PremiumState, StatusTone> = { invoiced: "neutral",
  "link-sent": "warn", paid: "done", "part-paid": "warn",
  overdue: "stop", credited: "neutral", refunded: "neutral" };

export const WORD: Record<PremiumState, string> = { invoiced:
  "bkPrem.stInvoiced", "link-sent": "bkPrem.stLinkSent",
  paid: "bkPrem.stPaid", "part-paid": "bkPrem.stPart",
  overdue: "bkPrem.stOverdue", credited: "bkPrem.stCredited",
  refunded: "bkPrem.stRefunded" };

function Premiums() {
  const { t } = useLocale();
  const { b, client, policy } = useNames();
  const { state } = useDemo();
  const st = (v: InvoiceView): PremiumState =>
    premiumStateOf(b, v, state.bkPrem);
  const kind = (v: InvoiceView): string =>
    v.inv.kind === "premium" ? t("bkPrem.kindPremium")
      : v.inv.kind === "endorsement" ? t("bkPrem.kindEndorsement")
        : t("bkPrem.kindFee");
  const owed = b.invoices.reduce((n, v) => n + v.owed, 0n);
  const late = b.invoices.reduce((n, v) => n + v.pastDue, 0n);
  const held = useHeldPremium();
  return (
    <FilterList title={t("bkPrem.title")}
      lede={`${t("bkPrem.lede")} ${t("bkPrem.demoNote")}${held.count > 0
        ? ` ${t("bkPrem.heldNote")}` : ""}`}
      rows={[...b.invoices]} rowKey={(v) => v.inv.id}
      summary={[{ label: t("bkPrem.summaryCount"),
        value: b.invoices.length },
      { label: t("bkPrem.summaryOwed"), value: <Money value={
        fils(owed)} size="sm" /> },
      { label: t("bkPrem.summaryPastDue"), value: <Money value={
        fils(late)} size="sm" /> },
      ...(held.count === 0 ? [] : [{ label: t("bkPrem.summaryHeld"),
        value: <Money value={fils(held.totalFils)} size="sm" /> }])]}
      searchText={(v) => `${v.inv.invoiceNo} ${client.get(
        v.inv.clientId) ?? ""} ${policy.get(v.inv.policyId ?? "") ?? ""}`}
      rowHref={(v) => href(v.inv.id)}
      segments={[
        { id: "all", label: t("bkPrem.segAll"), match: () => true },
        { id: "late", label: t("bkPrem.stOverdue"),
          match: (v) => st(v) === "overdue" },
        { id: "open", label: t("bkPrem.summaryOwed"),
          match: (v) => v.owed > 0n && st(v) !== "overdue" },
        { id: "paid", label: t("bkPrem.stPaid"),
          match: (v) => st(v) === "paid" },
      ]}
      columns={[
        { key: "no", label: t("bkPrem.colInvoice"), render: (v) => (
          <span className={s.cell}>{v.inv.invoiceNo}
            <small>{client.get(v.inv.clientId)}</small></span>) },
        { key: "pol", label: t("bkPrem.colPolicy"), render: (v) => (
          <span className={s.cell}>{policy.get(v.inv.policyId ?? "") ??
            "-"}<small>{kind(v)}, {v.line === "motor"
            ? t("bkPrem.lineMotor") : v.line === "home"
              ? t("bkPrem.lineHome") : v.line === "property"
                ? t("bkPrem.lineProperty")
                : t("bkPrem.lineMedical")}</small>
          </span>) },
        { key: "tot", label: t("bkPrem.colTotal"), end: true,
          render: (v) => <Money value={v.inv.totalFils} size="sm" /> },
        // Nothing owed shows "-"; when no invoice owes anything the
        // whole column would be blank, so it is left out.
        ...(owed === 0n ? [] : [{ key: "owed", label: t("bkPrem.colOwed"),
          end: true, render: (v: InvoiceView) => v.owed === 0n ? "-"
            : <Money value={v.owed} size="sm" /> }]),
        { key: "st", label: t("bkPrem.colStatus"), render: (v) => (
          <StatusPill tone={TONE[st(v)]}>{t(WORD[st(v)] as "bkPrem.stPaid")}
          </StatusPill>) },
      ]}
      empty={t("bkPrem.noRows")} />
  );
}

function PastDueList() {
  const { t } = useLocale();
  const { b, client, policy } = useNames();
  return (
    <FilterList title={t("bkPrem.pastDueTitle")}
      lede={t("bkPrem.pastDueLede")} rows={[...b.pastDue]}
      rowKey={(x) => x.invoiceId}
      summary={[{ label: t("bkPrem.summaryCount"),
        value: b.pastDue.length },
      { label: t("bkPrem.summaryPastDue"), value: <Money value={fils(
        b.pastDue.reduce((n, x) => n + x.owed, 0n))} size="sm" /> }]}
      searchText={(x) => `${x.invoiceNo} ${client.get(x.clientId) ?? ""}`}
      rowHref={(x) => href(x.invoiceId)}
      columns={[
        { key: "no", label: t("bkPrem.colInvoice"), render: (x:
          PastDue) => (<span className={s.cell}>{x.invoiceNo}
          <small>{client.get(x.clientId)}</small></span>) },
        { key: "pol", label: t("bkPrem.colPolicy"), render: (x) =>
          policy.get(x.policyId ?? "") ?? "-" },
        { key: "late", label: t("bkPrem.colLate"), end: true,
          render: (x) => String(x.daysLate) },
        { key: "owed", label: t("bkPrem.colOwed"), end: true,
          render: (x) => <Money value={x.owed} size="sm" /> },
      ]}
      empty={t("bkPrem.noPastDue")} />
  );
}
