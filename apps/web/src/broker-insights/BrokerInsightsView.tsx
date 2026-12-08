import { useMemo, useState } from "react";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { roleAllows } from "../nav/registry";
import { seatOf } from "../nav/seats";
import { Segmented } from "../ui/Button";
import { StatTile, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import { withTap44 } from "../ui/Tap44";
import tpl from "../ui/templates/templates.module.css";
import type { ViewProps } from "../views";
import { AREAS } from "./areas";
import { BookPanel, CashPanel, InsurersPanel, RetentionPanel }
  from "./BookPanels";
import { makeCtx } from "./ctx";
import { Lists } from "./Lists";
import {
  cashExplain,
  growthExplain,
  newBusinessExplain,
  inForceExplain,
  retentionExplain,
} from "./explain";
import { pctText } from "./fmt";
import { buildInsights } from "./model";
import { ChurnPanel, CrossPanel, LeadsPanel } from "./ScorePanels";
import { brokerBook } from "./source";
import { useWords, type WordKey } from "./words";
import s from "./broker-insights.module.css";

type Tab = "book" | "insurers" | "retention" | "cash" | "leads" | "churn" |
  "cross";
const TABS: readonly Tab[] = ["book", "insurers", "retention", "cash",
  "leads", "churn", "cross"];

/**
 * `#/broker-insights`: the broker's book of business, insurer
 * profitability, retention, cash flow by line, lead scores, renewal
 * risk and the cross-sell list. It reads the broker data set and writes
 * nothing. The principal broker and the sales team manager (and the
 * back-office seats the grant opens it for) only; the IT seat and a
 * bank company are refused. Every figure opens its working.
 */
function BrokerInsightsPage(_p: ViewProps) {
  const say = useWords();
  const { lang } = useLocale();
  const { state } = useDemo();
  const [tab, setTab] = useState<Tab>("book");
  const book = useMemo(() => brokerBook(), []);
  const ins = useMemo(() => buildInsights(book, state.bkPrem),
    [book, state.bkPrem]);
  const area = AREAS[0];
  if (area === undefined || !roleAllows(area, seatOf(state))) {
    return <p className={s.quiet}>{say("bi.outside")}</p>;
  }
  const c = makeCtx(say, lang, book, ins);
  const { book: bk, retention, cash } = ins;
  return (
    <div className={tpl.page}>
      <PageHead title={say("bi.title")} lede={say("bi.lede")}
        badge={<StatusChip tone="attention">{say("bi.badge")}</StatusChip>}
      />
      <ul className={s.strip} aria-label={say("bi.title")}>
        <li className={s.tile}>
          <StatTile flat informational={false}
            label={say("bi.tile.inForce")}
            sub={say("bi.tile.policies", { n: bk.nowCount })}
            value={
              <Explainable explanation={inForceExplain(say, bk,
                c.lineName)} className={s.hit}>
                <Money value={bk.nowFils} />
              </Explainable>} />
          <Lists say={say} ids={["premiums"]} />
        </li>
        <li className={s.tile}>
          {bk.growthComparable && bk.growthBps !== null ? (
            <StatTile flat informational={false}
              label={say("bi.tile.growth")}
              sub={say("bi.tile.growthSub", { n: bk.yearAgoCount })}
              value={
                <Explainable explanation={growthExplain(say, bk)}
                  className={s.hit}>
                  {pctText(bk.growthBps, true)}
                </Explainable>} />
          ) : (
            <StatTile flat informational={false}
              label={say("bi.tile.newBiz")}
              sub={say("bi.tile.newBizSub", { n: bk.newCount })}
              value={
                <Explainable explanation={newBusinessExplain(say, bk)}
                  className={s.hit}>
                  <Money value={bk.newFils} />
                </Explainable>} />
          )}
          <Lists say={say} ids={["clients"]} />
        </li>
        <li className={s.tile}>
          <StatTile flat informational={false}
            label={say("bi.tile.retention")}
            sub={say("bi.tile.retentionSub", { renewed: retention.total
              .renewed, lapsed: retention.total.lapsed })}
            value={
              <Explainable explanation={retentionExplain(say,
                retention.total, c.lineName("all"))} className={s.hit}>
                {retention.total.renewed + retention.total.lapsed === 0
                  ? say("bi.dash") : pctText(retention.total.rateBps)}
              </Explainable>} />
          <Lists say={say} ids={["renewals"]} />
        </li>
        <li className={s.tile}>
          <StatTile flat informational={false}
            label={say("bi.tile.pastDue")}
            sub={say("bi.tile.pastDueSub", { n: cash.pastDueCount })}
            value={
              <Explainable explanation={cashExplain(say, "pastDue",
                { line: "all", ...cash.totals }, c.lineName("all"))}
              className={s.hit}>
                <Money value={cash.totals.pastDueFils} />
              </Explainable>} />
          <Lists say={say} ids={["past-due"]} />
        </li>
      </ul>
      <Segmented<Tab> label={say("bi.viewLabel")} value={tab}
        className={s.tabs ?? ""}
        onChange={setTab}
        options={TABS.map((v) => ({ value: v,
          label: say(`bi.tab.${v}` as WordKey) }))} />
      <div role="region" aria-label={say(`bi.tab.${tab}` as WordKey)}
        className={s.stack}>
        {tab === "book" ? <BookPanel c={c} />
          : tab === "insurers" ? <InsurersPanel c={c} />
            : tab === "retention" ? <RetentionPanel c={c} />
              : tab === "cash" ? <CashPanel c={c} />
                : tab === "leads" ? <LeadsPanel c={c} />
                  : tab === "churn" ? <ChurnPanel c={c} />
                    : <CrossPanel c={c} />}
      </div>
    </div>
  );
}

/** The view, with 44 px targets on a phone (broker only). */
export const BrokerInsightsView = withTap44(BrokerInsightsPage);
