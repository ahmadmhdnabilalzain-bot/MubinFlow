import { Card, StatusChip } from "../../ui/kit";
import { Button } from "../../ui/Button";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { FAULT_DEMO_NOTE, FAULT_LABELS, faultRow } from "../../motorclaims";
import {
  allConfirmed, confirmField, FIELD_WORD, readReport, type Stepped,
} from "../flow";
import { readOf, sampleFor, type Linked } from "../source";
import type { McCase, ReportField } from "../state";
import s from "../broker-motorclaims.module.css";
import { W } from "../words";

const FIELDS: readonly ReportField[] = ["date", "reportNumber", "plate",
  "fault"];

/**
 * The police accident report, read from a SAMPLE (simulated). The
 * handler confirms each field before it counts; the client sees what
 * was read and that the handler will confirm it. Fault colours and
 * their meanings come from one table (motorclaims/faultLabels.ts).
 */
export function ReportCard(p: { l: Linked; c: McCase; staff: boolean;
  incident: string; onStep(x: Stepped, say: string): void }) {
  const { c } = p;
  const { lang } = useLocale();
  const read = (): void => {
    const found = readOf(sampleFor(p.l, c.claimNo, p.incident));
    p.onStep(readReport(c, found), "Read the sample police report");
  };
  const word = (f: ReportField): string => {
    const r = c.report;
    if (r === null) return "";
    if (f === "fault") return faultRow(r.fault)?.label ?? r.fault;
    // The client reads the date in words; the handler keeps the raw one.
    return f === "date" && !p.staff ? formatDate(r.date, lang) : r[f];
  };
  return (
    <Card as="section" labelledBy="mc-report" container>
      <h2 id="mc-report" className={s.h}>{W.report}</h2>
      <p className={s.demo}>{W.demoReport}</p>
      {c.report === null ? (
        <div className={s.row}>
          <p>{W.notRead}</p>
          <Button variant="primary" onClick={read}>{W.readIt}</Button>
        </div>
      ) : (
        <div className={s.stack}>
          <div className={s.paper} aria-label={W.reportAria}>
            <strong>{W.reportSample}</strong>
            <dl>
              {FIELDS.map((f) => (
                <div key={f} className={s.field}>
                  <dt>{FIELD_WORD[f]}</dt>
                  <dd>{word(f)}</dd>
                  {c.confirmed[f] === true
                    ? <StatusChip tone="positive">{W.confirmed}</StatusChip>
                    : p.staff
                      ? <Button size="s" onClick={() => p.onStep(
                        confirmField(c, f), `Confirmed the ${FIELD_WORD[f]}`)}
                      >{W.confirm(FIELD_WORD[f])}</Button>
                      : <StatusChip tone="neutral">{W.handlerWill}</StatusChip>}
                </div>
              ))}
            </dl>
          </div>
          {allConfirmed(c) ? <p>{W.allConfirmed}</p> : null}
          {p.staff ? <FaultTable /> : null}
        </div>
      )}
    </Card>
  );
}

function FaultTable() {
  return (
    <div>
      <h3 className={s.h}>{W.faultTitle}</h3>
      <ul className={s.fault}>
        {FAULT_LABELS.map((r) => (
          <li key={r.label}><span className={s.swatch} aria-hidden="true" />
            <strong>{r.label}</strong>: {r.meaning}</li>
        ))}
      </ul>
      <p className={s.demo}>{FAULT_DEMO_NOTE}</p>
    </div>
  );
}
