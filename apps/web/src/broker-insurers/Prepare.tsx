import { useState } from "react";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { Empty, PageHead } from "../ui/templates";
import { fils } from "@payroll/engine";
import { navigate } from "../demo/route";
import s from "./insurers.module.css";
import { totalsOf } from "./model";
import { openLinesOf } from "./model";
import { useRemit, useRemitSteps } from "./use";
import { DEMO_LINE, HOME_CRUMB, monthWords, W } from "./words";

/**
 * `#/broker-insurers/prepare[/<insurer>]`: choose an insurer and a
 * period, see what the remittance would carry, and prepare it. The
 * back office prepares; the principal broker releases (the button says
 * so). Nothing is paid.
 */
export function Prepare(p: { insurerId?: string | undefined }) {
  const { accounts, lines, list } = useRemit();
  const st = useRemitSteps();
  const open = accounts.filter((a) => a.months.length > 0);
  const [ins, setIns] = useState(p.insurerId ?? open[0]?.insurer.id ?? "");
  const account = open.find((a) => a.insurer.id === ins) ?? open[0];
  const months = account?.months ?? [];
  const [pick, setPick] = useState(months[0] ?? "");
  const month = months.includes(pick) ? pick : (months[0] ?? "");
  const ls = account === undefined ? []
    : openLinesOf(lines, list, account.insurer.id, month);
  const t = totalsOf(ls);
  return (
    <section>
      <PageHead title={W.prepare} lede={DEMO_LINE}
        crumbs={[HOME_CRUMB]} />
      {account === undefined ? (
        <Empty title={W.noneToRemit} />
      ) : (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          st.prepare(ls, account.insurer.id, month);
          navigate("broker-insurers", "insurer", account.insurer.id);
        }}>
          <label className={s.field}>{W.insurer}
            <select className={s.select} value={account.insurer.id}
              onChange={(e) => setIns(e.target.value)}>
              {open.map((a) => (
                <option key={a.insurer.id} value={a.insurer.id}>
                  {a.insurer.name}</option>))}
            </select></label>
          <label className={s.field}>Period
            <select className={s.select} value={month}
              onChange={(e) => setPick(e.target.value)}>
              {months.map((m) => (
                <option key={m} value={m}>{monthWords(m)}</option>))}
            </select></label>
          <div className={s.figures}>
            <span>{W.collected} <Money value={t.collected} size="sm" />
            </span>
            <span>{W.kept} <Money value={t.kept} size="sm" /></span>
            <span>{W.net} <Money value={fils(t.net)} size="sm" /></span>
          </div>
          <p className={s.hint}>{ls.length} receipt and credit lines. The
            back office prepares it; the principal broker releases it.</p>
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!st.can || ls.length === 0}>{W.prepareBtn}</button>
          </div>
        </form>)}
    </section>
  );
}
