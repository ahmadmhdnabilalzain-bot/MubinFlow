import {
  Explainable,
  ExplainLink,
  type Explanation,
} from "../components/explain";
import { Money } from "../ui/Money";
import { SectionHeader } from "../ui/kit";
import s from "./broker-insights.module.css";
import type { Ctx } from "./ctx";
import {
  cashExplain,
  monthExplain,
  perEffortExplain,
  ratioExplain,
  retentionExplain,
  shareExplain,
  type CashKind,
} from "./explain";
import { pctText } from "./fmt";
import { LINES, type CashLine, type InsurerRow, type Slice } from "./model";
import { Lists } from "./Lists";
import { DataTable } from "./Table";
import type { WordKey } from "./words";

/** The one "Why this figure" disclosure of a table: it opens the working
 * of the table's first row, as the worked example. */
function Why(p: { c: Ctx; ex: Explanation }) {
  return (
    <ExplainLink explanation={p.ex} className={s.hit}>
      {p.c.say("bi.why")}</ExplainLink>
  );
}

function SliceTable(p: { c: Ctx; label: string; rows: readonly Slice[];
  name(id: string): string; whole: Slice["fils"]; first: string }) {
  const { c } = p;
  const first = p.rows[0];
  return (
    <DataTable label={p.label} rows={p.rows} rowKey={(r) => r.id}
      cols={[
        { key: "n", label: p.first, render: (r) => (
          <span className={s.name}>{p.name(r.id)}</span>) },
        { key: "c", label: c.say("bi.col.policies"), end: true,
          render: (r) => r.count },
        { key: "p", label: c.say("bi.col.premium"), end: true,
          render: (r) => <Money value={r.fils} size="sm" /> },
        { key: "s", label: c.say("bi.col.share"), end: true,
          render: (r) => (
            <Explainable className={s.hit} explanation={shareExplain(
              c.say, p.name(r.id), r, p.whole)}>
              {pctText(r.shareBps)}</Explainable>) },
      ]}
      why={first === undefined ? undefined : (
        <Why c={c} ex={shareExplain(c.say, p.name(first.id), first,
          p.whole)} />)} />
  );
}

export function BookPanel({ c }: { c: Ctx }) {
  const book = c.ins.book;
  return (
    <div className={s.stack}>
      <div className={s.block}>
        <SectionHeader level={3} title={c.say("bi.book.growthTitle")} />
        <DataTable label={c.say("bi.book.growthTitle")} rows={book.months}
          rowKey={(m) => m.month}
          cols={[
            { key: "m", label: c.say("bi.col.month"), render: (m) => (
              <span className={s.name}>{c.monthName(m.month)}</span>) },
            { key: "w", label: c.say("bi.book.col.written"), end: true,
              render: (m) => (
                <span className={s.cell}>
                  <Explainable explanation={monthExplain(c.say, m.month,
                    c.monthName(m.month), m.written, m.writtenFils)}
                  className={s.hit}>
                    <Money value={m.writtenFils} size="sm" />
                  </Explainable>
                  <span className={s.sub}>{c.say("bi.book.mix",
                    { fresh: m.fresh, renewed: m.renewed })}</span>
                </span>) },
            { key: "i", label: c.say("bi.book.col.inForce"), end: true,
              render: (m) => (
                <span className={s.cell}>
                  <Money value={m.inForceFils} size="sm" />
                  <span className={s.sub}>{c.say("bi.tile.policies",
                    { n: m.inForce })}</span>
                </span>) },
          ]} />
        <p className={s.quiet}>{c.say("bi.book.thin")}</p>
      </div>
      <div className={s.block}>
        <SectionHeader level={3} title={c.say("bi.book.byLine")} />
        <SliceTable c={c} label={c.say("bi.book.byLine")} rows={book.byLine}
          name={c.lineName} whole={book.nowFils}
          first={c.say("bi.col.line")} />
      </div>
      <div className={s.block}>
        <SectionHeader level={3} title={c.say("bi.book.byInsurer")} />
        <SliceTable c={c} label={c.say("bi.book.byInsurer")}
          rows={book.byInsurer} name={c.insurerName} whole={book.nowFils}
          first={c.say("bi.col.insurer")} />
      </div>
      <Lists say={c.say} ids={["clients"]} />
    </div>
  );
}

export function InsurersPanel({ c }: { c: Ctx }) {
  const rows = [...c.ins.insurers].sort((a, b) => a.rank - b.rank);
  const total = rows.length;
  const first = rows[0];
  return (
    <div className={s.block}>
      <SectionHeader level={3} title={c.say("bi.ins.title")}
        sub={c.say("bi.ins.lede")} />
      <DataTable label={c.say("bi.ins.title")} rows={rows}
        rowKey={(r: InsurerRow) => r.insurerId}
        cols={[
          { key: "n", label: c.say("bi.col.insurer"), render: (r) => (
            <span className={s.name}>{c.insurerName(r.insurerId)}
              <span className={s.sub}>{c.say("bi.ins.rank",
                { n: r.rank })}</span></span>) },
          { key: "p", label: c.say("bi.ins.col.placed"), end: true,
            render: (r) => <Money value={r.placedFils} size="sm" /> },
          { key: "m", label: c.say("bi.ins.col.commission"), end: true,
            render: (r) => <Money value={r.commissionFils} size="sm" /> },
          { key: "k", label: c.say("bi.ins.col.claims"), end: true,
            render: (r) => (
              <span className={s.cell}>
                <Money value={r.settledFils} size="sm" />
                <span className={s.sub}>{c.say("bi.ins.col.open")}:{" "}
                  {r.claimsOpen}</span></span>) },
          { key: "r", label: c.say("bi.ins.col.ratio"), end: true,
            render: (r) => (
              <Explainable className={s.hit} explanation={ratioExplain(
                c.say, c.insurerName(r.insurerId), r)}>
                {pctText(r.claimsRatioBps)}</Explainable>) },
          { key: "e", label: c.say("bi.ins.col.effort"), end: true,
            render: (r) => r.effort },
          { key: "u", label: c.say("bi.ins.col.per"), end: true,
            render: (r) => (
              <Explainable className={s.hit} explanation={perEffortExplain(
                c.say, c.insurerName(r.insurerId), r, total)}>
                <Money value={r.perEffortFils} size="sm" />
              </Explainable>) },
        ]}
        why={first === undefined ? undefined : (
          <Why c={c} ex={perEffortExplain(c.say, c.insurerName(
            first.insurerId), first, total)} />)} />
      <Lists say={c.say} ids={["statements", "motor-claims",
        "medical-claims"]} />
    </div>
  );
}

export function RetentionPanel({ c }: { c: Ctx }) {
  const r = c.ins.retention;
  const rows = [r.total, ...r.byLine];
  return (
    <div className={s.block}>
      <SectionHeader level={3} title={c.say("bi.ret.title")}
        sub={c.say("bi.ret.lede")} />
      <DataTable label={c.say("bi.ret.title")} rows={rows}
        rowKey={(x) => x.line}
        cols={[
          { key: "l", label: c.say("bi.col.line"), render: (x) => (
            <span className={s.name}>{c.lineName(x.line)}</span>) },
          { key: "a", label: c.say("bi.ret.col.renewed"), end: true,
            render: (x) => x.renewed },
          { key: "b", label: c.say("bi.ret.col.lapsed"), end: true,
            render: (x) => x.lapsed },
          { key: "r", label: c.say("bi.ret.col.rate"), end: true,
            render: (x) => (
              <Explainable className={s.hit} explanation={retentionExplain(
                c.say, x, c.lineName(x.line))}>
                {x.renewed + x.lapsed === 0 ? c.say("bi.dash")
                  : pctText(x.rateBps)}</Explainable>) },
        ]}
        why={<Why c={c} ex={retentionExplain(c.say, r.total,
          c.lineName(r.total.line))} />} />
      <p className={s.quiet}>{c.say("bi.ret.dueSoon",
        { n: r.dueSoon })}</p>
      <Lists say={c.say} ids={["renewals", "clients"]} />
    </div>
  );
}

const KINDS: readonly CashKind[] = ["billed", "collected", "outstanding",
  "pastDue", "commission", "statement"];
const KEY: Record<CashKind, keyof Omit<CashLine, "line">> = {
  billed: "billedFils", collected: "collectedFils",
  outstanding: "outstandingFils", pastDue: "pastDueFils",
  commission: "commissionFils", statement: "statementFils" };
const HEAD: Record<CashKind, WordKey> = {
  billed: "bi.cash.col.billed", collected: "bi.cash.col.collected",
  outstanding: "bi.cash.col.outstanding", pastDue: "bi.cash.col.pastDue",
  commission: "bi.cash.col.commission", statement: "bi.cash.col.statement" };

export function CashPanel({ c }: { c: Ctx }) {
  const cash = c.ins.cash;
  return (
    <div className={s.stack}>
      <div className={s.block}>
        <SectionHeader level={3} title={c.say("bi.cash.title")}
          sub={c.say("bi.cash.lede")} />
        <DataTable label={c.say("bi.cash.title")} rows={cash.lines}
          rowKey={(r) => r.line}
          cols={[
            { key: "l", label: c.say("bi.col.line"), render: (r) => (
              <span className={s.name}>{c.lineName(r.line)}</span>) },
            ...KINDS.map((k) => ({ key: k, label: c.say(HEAD[k]),
              end: true as const,
              render: (r: CashLine) => (
                <Explainable explanation={cashExplain(c.say, k, r,
                  c.lineName(r.line))} className={s.hit}>
                  <Money value={r[KEY[k]]} size="sm" />
                </Explainable>) })),
          ]}
          foot={[c.say("bi.cash.total"), ...KINDS.map((k) => (
            <Money key={k} value={cash.totals[KEY[k]]} size="sm" />))]} />
        <p className={s.quiet}>{c.say("bi.cash.demo")}</p>
        <Lists say={c.say} ids={["premiums", "past-due", "expected",
          "statements"]} />
      </div>
      <div className={s.block}>
        <SectionHeader level={3} title={c.say("bi.cash.monthsTitle")} />
        <DataTable label={c.say("bi.cash.monthsTitle")} rows={cash.months}
          rowKey={(m) => m.month}
          cols={[
            { key: "m", label: c.say("bi.col.month"), render: (m) => (
              <span className={s.name}>{c.monthName(m.month)}</span>) },
            ...LINES.map((l) => ({ key: l, label: c.lineName(l),
              end: true as const,
              render: (m: (typeof cash.months)[number]) => (
                <Money value={m.collected[l]} size="sm" />) })),
          ]} />
      </div>
    </div>
  );
}
