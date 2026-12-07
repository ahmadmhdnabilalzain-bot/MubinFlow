import { Explainable } from "../components/explain";
import { totals, type OptionTotals, type Quotation }
  from "../quotebuilder";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { explainOption } from "./explain";
import { addOnWord, W } from "./words";
import s from "./bq.module.css";

/** The plan terms a medical quotation shows: limit, network, co-pay and
 * deductible (the rest stay in the comparison). */
const KEY_TERMS = /^(Annual limit|Network|Outpatient co-pay|Deductible)/;

/** One option's price lines: premium, add-ons, fee, subtotal, VAT, total. */
export function OptionTotalsView(p: { q: Quotation; optionId: string;
  t: OptionTotals }) {
  const o = p.q.options.find((x) => x.id === p.optionId)!;
  const { t } = p;
  return (
    <dl className={s.totals}>
      <div><dt>{W.premium}</dt><dd><Money value={t.premium} size="sm" /></dd>
      </div>
      {t.addOns > 0n && <div><dt>Add-ons</dt>
        <dd><Money value={t.addOns} size="sm" /></dd></div>}
      {t.brokerFee > 0n && <div><dt>{W.brokerFee}</dt>
        <dd><Money value={t.brokerFee} size="sm" /></dd></div>}
      <div><dt>{W.subtotal}</dt><dd><Money value={t.subtotal} size="sm" /></dd>
      </div>
      <div><dt>VAT at 5%</dt><dd><Money value={t.vat} size="sm" /></dd>
      </div>
      <div className={s.grand}><dt>{W.total}</dt><dd>
        <Explainable explanation={explainOption(p.q, o, t)}>
          <Money value={t.total} size="md" /></Explainable></dd></div>
    </dl>
  );
}

/** The options on the quotation: recommend one, take one off. */
export function Picked(p: { q: Quotation; locked: boolean;
  onRecommend: (id: string) => void; onRemove: (id: string) => void }) {
  const { q } = p;
  const t = totals(q);
  if (q.options.length === 0) {
    return <p className={s.muted}>{W.nothingYet}</p>;
  }
  return (
    <div className={s.grid}>
      {q.options.map((o, i) => (
        <section key={o.id} aria-label={`Option ${i + 1}, ${o.insurerName}`}
          className={`${s.card} ${o.id === q.recommendedId
            ? s.recommended : ""}`}>
          <div className={s.cardTop}><strong>{o.insurerName}</strong>
            <span>{o.product}</span></div>
          {p.locked && o.id === q.recommendedId && (
            <p className={s.tag}>{W.recommendedTag}</p>)}
          {p.locked && o.line === "medical" && (
            <ul className={s.terms} role="list">
              {o.terms.filter((x) => KEY_TERMS.test(x)).map((x) =>
                <li key={x}>{x}</li>)}</ul>)}
          {o.addOns.length > 0 && <p className={s.muted}>
            {o.addOns.map((a) => addOnWord(a.code)).join(", ")}</p>}
          <OptionTotalsView q={q} optionId={o.id} t={t[i]!} />
          {!p.locked && (
            <div className={s.bar}>
              <label className={s.check}>
                <input type="radio" name="recommended"
                  checked={o.id === q.recommendedId}
                  onChange={() => p.onRecommend(o.id)} />
                <span>{W.recommended}</span></label>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => p.onRemove(o.id)}>{W.remove}</button>
            </div>)}
        </section>))}
    </div>
  );
}
