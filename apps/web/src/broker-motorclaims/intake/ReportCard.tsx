import { Card, StatusChip } from "../../ui/kit";
import { Button } from "../../ui/Button";
import { FAULT_LABELS, faultRow } from "../../motorclaims";
import {
  allConfirmed, confirmField, FIELD_WORD, readReport, type Stepped,
} from "../flow";
import { readOf, sampleFor, type Linked } from "../source";
import type { McCase, ReportField } from "../state";
import s from "../broker-motorclaims.module.css";

const FIELDS: readonly ReportField[] = ["date", "reportNumber", "plate",
  "fault"];

function claimNo(c: McCase): number {
  return Number(/(\d+)$/.exec(c.claimNo)?.[1] ?? 0);
}

/**
 * The police accident report, read from a SAMPLE (simulated). The
 * handler confirms each field before it counts; the client sees what
 * was read and that the handler will confirm it. Fault colours and
 * their meanings come from one table (motorclaims/faultLabels.ts).
 */
export function ReportCard(p: { l: Linked; c: McCase; staff: boolean;
  incident: string; onStep(x: Stepped, say: string): void }) {
  const { c } = p;
  const read = (): void => {
    const found = readOf(sampleFor(p.l, claimNo(c), p.incident));
    p.onStep(readReport(c, found), "Read the sample police report");
  };
  const word = (f: ReportField): string => {
    const r = c.report;
    if (r === null) return "";
    return f === "fault" ? faultRow(r.fault)?.label ?? r.fault : r[f];
  };
  return (
    <Card as="section" labelledBy="mc-report" container>
      <h2 id="mc-report" className={s.h}>Police accident report</h2>
      <p className={s.demo}>Demo: the reader works on a sample report, not
        on a real document.</p>
      {c.report === null ? (
        <div className={s.row}>
          <p>The report has not been read yet.</p>
          <Button variant="primary" onClick={read}>Read the sample report
          </Button>
        </div>
      ) : (
        <div className={s.stack}>
          <div className={s.paper} aria-label="Sample police report">
            <strong>Police accident report (sample)</strong>
            <dl>
              {FIELDS.map((f) => (
                <div key={f} className={s.field}>
                  <dt>{FIELD_WORD[f]}</dt>
                  <dd>{word(f)}</dd>
                  {c.confirmed[f] === true
                    ? <StatusChip tone="positive">Confirmed</StatusChip>
                    : p.staff
                      ? <Button size="s" onClick={() => p.onStep(
                        confirmField(c, f), `Confirmed the ${FIELD_WORD[f]}`)}
                      >Confirm {FIELD_WORD[f]}</Button>
                      : <StatusChip tone="neutral">Your handler will confirm
                      </StatusChip>}
                </div>
              ))}
            </dl>
          </div>
          {allConfirmed(c) ? <p>Every field is confirmed.</p> : null}
          {p.staff ? <FaultTable /> : null}
        </div>
      )}
    </Card>
  );
}

function FaultTable() {
  return (
    <div>
      <h3 className={s.h}>Fault slip colours</h3>
      <ul className={s.fault}>
        {FAULT_LABELS.map((r) => (
          <li key={r.label}><span className={s.swatch} aria-hidden="true" />
            <strong>{r.label}</strong>: {r.meaning}</li>
        ))}
      </ul>
    </div>
  );
}
