import { Explainable } from "../components/explain/Explain";
import { Outside } from "../pay/parts";
import { Money } from "../ui/Money";
import { FilterList, KeyValues, ReportPage, type Cell }
  from "../ui/templates";
import s from "./broker-commission.module.css";
import { payeeWhy } from "./explain";
import {
  inBookReceived, LINE_WORD, PAYEE_WORD, payeeStatements, rateText,
  splitGap, splitTie,
  type Payee, type ShareLine,
} from "./model";
import { useChecks } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, MONTH_TEXT, W } from "./words";

/**
 * `#/broker-commissions/splits`: producer commission for the month.
 * Each commission an insurer paid is split between the producer, the
 * account handler and the agency (the remainder); the shares add up to
 * the commission to the fils. A payee's row opens their statement.
 */
export function Splits() {
  const { book, checks } = useChecks();
  const payees = payeeStatements(book, checks);
  const rows: Cell[][] = payees.map((p) => [PAYEE_WORD(p.payee),
    p.lines.length, { fils: p.total }]);
  const total = inBookReceived(checks);
  const tie = splitTie(checks, payees);
  const gap = splitGap(tie);
  return (
    <ReportPage title={W.splitsTitle} period={MONTH_TEXT}
      figure={{ label: W.paidOnBook,
        value: <Money value={total} size="lg" tween={false} /> }}
      columns={[{ label: W.payee }, { label: W.lines, end: true },
        { label: W.share, end: true, money: true }]}
      rows={rows} total={["All payees", payees.reduce((n, p) =>
        n + p.lines.length, 0), { fils: total }]}
      explain={(r, c) => c === 2 && r < payees.length
        ? payeeWhy(payees[r]!, PAYEE_WORD(payees[r]!.payee)) : undefined}
      rowHref={(r) => href("splits", payees[r]!.payee)}
      chart={(
        <div>
          <h3>{W.tieHead}</h3>
          {gap.gap === 0n ? <p className={s.why}>{W.noGap}</p> : (
            <p className={s.why}>{W.gapStart}{" "}
              <Money value={gap.gap} size="sm" />{" "}
              {W.gapBecause} <Money value={gap.held} size="sm" />{" "}
              {W.gapHeld}{gap.other === 0n ? "." : <>{W.gapAnd}
                <Money value={gap.other} size="sm" /> {W.gapOther}</>}</p>)}
          <KeyValues items={[
            { label: W.receivedThisMonth, value: <Money
              value={tie.received} size="sm" /> },
            { label: W.heldLine, value: <Money value={tie.held}
              size="sm" /> },
            { label: W.paidOnBook, value: <Money value={tie.inBook}
              size="sm" /> },
            { label: W.peopleShare, value: <Money value={tie.people}
              size="sm" /> },
            { label: W.houseShare, value: <Money value={tie.house}
              size="sm" /> }]} />
        </div>)}
      note={`${DEMO_LINE} A line on a policy that is not in the book pays ` +
        "nobody."}
      csvName="broker-producer-commission-2026-10" crumbs={[]} />
  );
}

/** `#/broker-commissions/splits/<payee>`: one payee's statement. */
export function PayeePage(p: { payee: string }) {
  const { book, checks } = useChecks();
  const mine = payeeStatements(book, checks).find((x) =>
    x.payee === p.payee);
  if (mine === undefined) return <Outside />;
  const word = PAYEE_WORD(mine.payee as Payee);
  return (
    <FilterList title={`${word}: commission statement`}
      lede={`${MONTH_TEXT}. The shares of each line an insurer paid.`}
      crumbs={[HOME_CRUMB, { label: W.splitsTitle,
        href: href("splits") }]}
      meta={<Explainable explanation={payeeWhy(mine, word)}>
        <Money value={mine.total} size="md" /></Explainable>}
      rows={mine.lines} rowKey={(l) => l.key}
      searchText={(l) => l.policyNo}
      rowHref={(l) => href("statements", `stm-${l.insurerId.slice(4)}` +
        "-2026-10")}
      columns={[
        { key: "p", label: W.policy, render: (l: ShareLine) =>
          l.policyNo },
        { key: "k", label: W.line, render: (l) => LINE_WORD[l.kind] },
        { key: "c", label: W.commissionPaid, end: true, render: (l) =>
          <Money value={l.commission} size="sm" signed /> },
        { key: "b", label: W.share, end: true, render: (l) =>
          `${rateText(BigInt(l.bps))}` },
        { key: "s", label: W.amount, end: true, render: (l) =>
          <Money value={l.share} size="sm" signed /> }]}
      empty="No commission this month." />
  );
}
