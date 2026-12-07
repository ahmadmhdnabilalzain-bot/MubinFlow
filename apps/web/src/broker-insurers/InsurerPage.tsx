import { fils } from "@payroll/engine";
import { Money } from "../ui/Money";
import { Outside } from "../pay/parts";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { KeyValues, RecordTabs, StatusPill } from "../ui/templates";
import { Explainable } from "../components/explain/Explain";
import s from "./insurers.module.css";
import type { InsurerAccount, RemitLine } from "./model";
import { why } from "./why";
import { useRemit } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, monthWords, W } from "./words";

/** The policies of an account: one row per policy, its figures added. */
function PolicyRows(p: { a: InsurerAccount }) {
  const by = new Map<string, RemitLine[]>();
  for (const l of p.a.lines) by.set(l.policyNo,
    [...(by.get(l.policyNo) ?? []), l]);
  return (
    <ul className={s.list}>
      {[...by.entries()].map(([no, ls]) => {
        const c = ls.reduce((n, l) => n + l.collected, 0n);
        const k = ls.reduce((n, l) => n + l.commission + l.vat, 0n);
        return (
          <li key={no} className={s.item}>
            <h3>{no}</h3>
            <div className={s.figures}>
              <span>{W.collected} <Money value={fils(c)} size="sm"
                signed /></span>
              <span>{W.kept} <Money value={fils(k)} size="sm" signed />
              </span>
              <span>{W.net} <Money value={fils(c - k)} size="sm"
                signed /></span>
            </div>
          </li>);
      })}
    </ul>
  );
}

function ReceiptRows(p: { a: InsurerAccount }) {
  const { lang } = useLocale();
  return (
    <ul className={s.list}>
      {[...p.a.lines].reverse().map((l) => (
        <li key={l.id} className={s.item}>
          <h3>{l.refNo}</h3>
          <p>{l.kind === "credit" ? "Credit note" : "Receipt"}, policy{" "}
            {l.policyNo}, {formatDate(l.date, lang)}</p>
          <div className={s.figures}>
            <span>{W.collected} <Money value={l.collected} size="sm"
              signed /></span>
            <span>{W.kept} <Money value={fils(l.commission + l.vat)}
              size="sm" signed /></span>
          </div>
        </li>))}
    </ul>
  );
}

/** `#/broker-insurers/insurer/<id>`: one insurer's account. */
export function InsurerPage(p: { id: string }) {
  const { accounts } = useRemit();
  const { lang } = useLocale();
  const a = accounts.find((x) => x.insurer.id === p.id);
  if (a === undefined) return <Outside />;
  return (
    <RecordTabs title={a.insurer.name}
      lede={`Premium account. ${DEMO_LINE}`}
      crumbs={[HOME_CRUMB]}
      status={{ word: a.toRemit > 0n ? "To remit" : "Settled",
        tone: a.toRemit > 0n ? "warn" : "done" }}
      next={a.months.length > 0
        ? `Open to remit: ${a.months.map(monthWords).join(", ")}.`
        : W.noneToRemit}
      stats={[
        { label: W.collected, value: <Money value={a.collected}
          size="md" /> },
        { label: W.kept, value: <Money value={a.kept} size="md" /> },
        { label: W.remitted, value: <Money value={a.remitted}
          size="md" /> },
        { label: W.toRemit, value: <Explainable
          explanation={why(a)}><Money value={a.toRemit}
            size="md" /></Explainable> }]}
      actions={<>
        <a className={`${b.btn} ${b.primary}`}
          href={href("prepare", a.insurer.id)}>{W.prepare}</a>
        <a className={`${b.btn} ${b.secondary}`}
          href={href("statement", a.insurer.id)}>{W.statement}</a></>}
      tabs={[
        { id: "policies", label: W.policies,
          render: () => <PolicyRows a={a} /> },
        { id: "receipts", label: W.receipts, count: a.lines.length,
          render: () => <ReceiptRows a={a} /> },
        { id: "remits", label: W.remittances,
          count: a.remittances.length, render: () => (
            a.remittances.length === 0 ? <p>No remittance yet.</p> : (
              <ul className={s.list}>{a.remittances.map((r) => (
                <li key={r.id} className={s.item}>
                  <h3><a href={href("remittance", r.id)}>{r.no}</a></h3>
                  <div className={s.figures}>
                    <span>{monthWords(r.month)}</span>
                    <span><Money value={r.net} size="sm" /></span>
                    <StatusPill tone={r.releasedBy === null ? "warn"
                      : "done"}>{r.releasedBy === null
                        ? "Waiting for release" : `Released ${
                          formatDate(r.releasedOn ?? "", lang)}`}
                    </StatusPill>
                  </div>
                </li>))}</ul>)) },
        { id: "about", label: "About", render: () => (
          <KeyValues items={[
            { label: W.insurer, value: a.insurer.name },
            { label: "Commission terms", value: a.insurer.paymentTerms
              .note }]} />) }]} />
  );
}
