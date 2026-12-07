import { Money } from "../ui/Money";
import { Outside } from "../pay/parts";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { KeyValues, RecordTabs } from "../ui/templates";
import { fils } from "@payroll/engine";
import s from "./insurers.module.css";
import { bankFile } from "./file";
import { insurerOf } from "./model";
import { remittanceLines } from "./postings";
import { useRemit, useRemitSteps } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, monthWords, W } from "./words";

const ACCOUNT_WORD: Record<string, string> = {
  "2010": "Premium payable to the insurer", "1010": "Bank",
  "4010": "Commission income kept", "2310": "Output VAT" };

function download(name: string, body: string): void {
  const url = URL.createObjectURL(new Blob([body],
    { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** `#/broker-insurers/remittance/<id>`: lines, file, journal, release. */
export function RemittancePage(p: { id: string }) {
  const { list, lines } = useRemit();
  const { lang } = useLocale();
  const st = useRemitSteps();
  const r = list.find((x) => x.id === p.id);
  const ins = r === undefined ? undefined : insurerOf(r.insurerId);
  if (r === undefined || ins === undefined) return <Outside />;
  const mine = lines.filter((l) => r.lineIds.includes(l.id));
  const rule = st.rule(r);
  const released = r.releasedBy !== null;
  const file = bankFile(r, mine.length);
  return (
    <RecordTabs title={`${r.no}, ${ins.name}`}
      lede={`${monthWords(r.month)} premium remittance. ${DEMO_LINE}`}
      crumbs={[HOME_CRUMB, { label: ins.name,
        href: href("insurer", ins.id) }]}
      status={released ? { word: "Released", tone: "done" }
        : { word: "Waiting for release", tone: "warn" }}
      next={released ? `Released on ${formatDate(r.releasedOn ?? "", lang)}.`
        + " The journal is in the ledger."
        : "Prepared. The principal broker releases it."}
      stats={[
        { label: W.collected, value: <Money value={r.collected}
          size="md" /> },
        { label: W.kept, value: <Money value={fils(r.commission + r.vat)}
          size="md" /> },
        { label: W.net, value: <Money value={r.net} size="md" /> }]}
      actions={<>
        {rule.show && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!rule.enabled} aria-describedby="release-reason"
            onClick={() => st.release(r)}>{W.release}</button>)}
        {rule.reason !== null && (
          <span id="release-reason" className={s.hint}>{rule.reason}</span>)}
        {st.can && !released && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => st.unprepare(r)}>{W.takeBack}</button>)}
        {st.can && released && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => st.unrelease(r)}>{W.takeBackRelease}</button>)}
        <a className={`${b.btn} ${b.secondary}`}
          href={href("statement", ins.id)}>{W.statement}</a></>}
      tabs={[
        { id: "lines", label: "Lines", count: mine.length,
          render: () => (
            <ul className={s.list}>{mine.map((l) => (
              <li key={l.id} className={s.item}>
                <h3>{l.policyNo}</h3>
                <p>{l.kind === "credit" ? "Credit note" : "Receipt"}{" "}
                  {l.refNo}, {formatDate(l.date, lang)}</p>
                <div className={s.figures}>
                  <span>{W.collected} <Money value={l.collected} size="sm"
                    signed /></span>
                  <span>{W.kept} <Money value={fils(l.commission + l.vat)}
                    size="sm" signed /></span>
                  <span>{W.net} <Money value={l.net} size="sm" signed />
                  </span>
                </div>
              </li>))}</ul>) },
        { id: "file", label: "Payment file (Demo)", render: () => (
          <div>
            <pre className={s.file}>{file}</pre>
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => download(`${r.no}-demo-payment-file.txt`,
                  file)}>Download the Demo file</button>
            </div>
          </div>) },
        { id: "journal", label: "Journal", render: () => (
          <div>
            <p className={s.hint}>{released
              ? "Posted to the ledger when released."
              : "Posted to the ledger when the principal broker releases."}
            </p>
            <KeyValues items={remittanceLines(r).map((l) => ({
              label: `${l.debit > 0n ? "Dr" : "Cr"} ${l.account}, ${
                ACCOUNT_WORD[l.account] ?? l.account}`,
              value: <Money value={fils(l.debit > 0n ? l.debit
                : l.credit)} size="sm" /> }))} />
          </div>) }]} />
  );
}
