import type { CSSProperties } from "react";
import {
  QuoteBuilderError, MAX_OPTIONS, medicalOption, motorOption,
  planTerms, type AddOnCode, type MedicalRating, type MotorRating,
  type Quotation, type QuoteOption,
} from "../quotebuilder";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { medicalResults, motorResults, panel, type Chosen }
  from "./panel";
import { addOnWord, COVER_WORD, DEMO_PANEL, W } from "./words";
import s from "./bq.module.css";

/**
 * The insurer panel's results side by side: cheapest first, each with
 * its excess, add-ons (included, optional with its price, or not
 * offered) and a button to put it on the quotation. An insurer that
 * cannot quote the risk says why.
 */
type Rated = MotorRating | MedicalRating;
const total = (r: Rated): bigint => r.eligible ? r.total : 0n;

export function Results(p: { q: Quotation; asOfYear: number;
  chosen: Chosen; onChosen: (c: Chosen) => void;
  onAdd: (o: QuoteOption) => void }) {
  const { q } = p;
  let rated: Rated[];
  try {
    rated = q.risk.line === "motor"
      ? motorResults(q.risk, p.asOfYear, p.chosen)
      : medicalResults(q.risk);
  } catch (e) {
    if (!(e instanceof QuoteBuilderError)) throw e;
    return <p className={s.error} role="alert">{e.message}</p>;
  }
  rated.sort((x, y) => Number(!y.eligible) - Number(!x.eligible) ||
    Number(total(x) - total(y)));
  const first = rated.find((r) => r.eligible);
  // "Lowest price" is shown only when one option is cheaper than the
  // rest; options sharing the lowest total read "Same price" instead.
  const tied = first === undefined ? [] : rated.filter((r) =>
    r.eligible && total(r) === total(first));
  const priceTag = (r: Rated): string | null =>
    !r.eligible || first === undefined || total(r) !== total(first)
      ? null : tied.length > 1 ? W.samePrice : W.lowest;
  const full = q.options.length >= MAX_OPTIONS;
  const lineCount = Math.max(0, ...rated.map((r) => !r.eligible ? 0
    : r.line === "motor" ? r.addOns.length : r.terms.length));
  // Rows every card shares: head, price, note, the lines, the button.
  const rows = 3 + lineCount + 1;
  const idFor = (r: MotorRating | MedicalRating): string =>
    `${q.id}-${r.eligible && r.line === "medical" ? r.planId
      : r.insurerId}`;
  const toggle = (ins: string, code: AddOnCode, on: boolean): void => {
    const now = p.chosen[ins] ?? [];
    p.onChosen({ ...p.chosen, [ins]: on ? [...now, code]
      : now.filter((c) => c !== code) });
  };
  return (
    <div className={s.stack}>
      <p className={s.honest}>{DEMO_PANEL}</p>
      <div className={s.cmp} role="list" aria-label={W.insurerResults}
        style={{ "--rows": rows } as CSSProperties}>
        {rated.map((r) => {
          const has = q.options.some((o) => o.id === idFor(r));
          const sameInsurer = q.options.find((o) =>
            o.insurerId === r.insurerId && q.risk.line === "motor");
          return (
            <section key={idFor(r)} className={s.cmpCard} role="listitem"
              aria-label={r.insurerName}>
              <div className={s.cmpHead}>
                <strong>{r.insurerName}</strong>
                {priceTag(r) !== null && <small>{priceTag(r)}</small>}
              </div>
              {!r.eligible ? (
                <p className={s.muted}>{
                  W.cannotQuote(r.reasons.join(" "))}</p>
              ) : (
                <>
                  <div className={s.cmpHead}>
                    <span>{r.line === "medical" ? r.planName
                      : r.cover === "comprehensive" ? COVER_WORD.comprehensive
                        : COVER_WORD.third_party}</span>
                    <Money value={r.total} size="md" />
                  </div>
                  <p className={s.muted}>{W.totalVat}{" "}
                    <Money value={r.premium} size="sm" />; {r.line ===
                    "motor" ? W.excess : W.deductible}{" "}
                    <Money value={r.excess} size="sm" />.</p>
                  {r.line === "motor" ? (
                    <ul className={s.cmpLines} role="list">
                      {r.addOns.map((a) => a.status === "not_offered" ? (
                        <li key={a.code}>
                          <span className={s.addRow}>
                            <span className={`${s.addSlot} ${s.slotNone}`}
                              aria-hidden="true" />
                            <span className={s.addText}>
                              <span>{addOnWord(a.code)}</span>
                              <small className={s.muted}>{W.notOffered}
                              </small></span></span></li>
                      ) : a.status === "included" ? (
                        <li key={a.code}>
                          <span className={s.addRow}>
                            <span className={`${s.addSlot} ${s.slotIn}`}
                              aria-hidden="true" />
                            <span className={s.addText}>
                              <span>{addOnWord(a.code)}</span>
                              <small>{W.included}</small></span></span></li>
                      ) : (
                        <li key={a.code}>
                          <label className={`${s.check} ${s.addRow}`}>
                            <input type="checkbox" checked={a.selected}
                              onChange={(e) => toggle(r.insurerId, a.code,
                                e.target.checked)} />
                            <span className={s.addText}>
                              <span>{addOnWord(a.code)}</span>
                              <small><Money value={a.listPrice}
                                size="sm" /></small></span>
                          </label></li>))}
                    </ul>
                  ) : (
                    <ul className={s.cmpLines} role="list">
                      {r.terms.map((t) => <li key={t}>{t}</li>)}
                    </ul>)}
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    style={{ gridRow: rows }}
                    disabled={full && !has && sameInsurer === undefined}
                    onClick={() => p.onAdd(r.line === "motor"
                      ? motorOption(idFor(r), r)
                      : medicalOption(idFor(r), r))}>
                    {has || sameInsurer !== undefined
                      ? W.updateOn : full ? W.upToThree : W.addTo}
                  </button>
                </>)}
            </section>);
        })}
      </div>
      {full && <p className={s.muted}>{W.maxOptions}</p>}
    </div>
  );
}

export { panel, planTerms };
