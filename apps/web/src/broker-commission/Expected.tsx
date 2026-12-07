import { Explainable } from "../components/explain/Explain";
import { Money } from "../ui/Money";
import { FilterList, KeyValues, RecordTabs, StatusPill,
  type StatusTone } from "../ui/templates";
import { Outside } from "../pay/parts";
import { expectedWhy } from "./explain";
import { EXCEPTION_WORD, expectedRows, LINE_WORD, rateText,
  type ExpectedRow } from "./model";
import { useChecks } from "./use";
import { HOME_CRUMB, href, W } from "./words";

const WORD = (s: ExpectedRow["status"]): string => s === "matched"
  ? W.matched : s === "other_month" ? "Another month"
    : EXCEPTION_WORD[s];
const TONE = (s: ExpectedRow["status"]): StatusTone => s === "matched"
  ? "ok" : s === "other_month" ? "neutral" : "warn";

/** `#/broker-commissions/expected`: what each insurer owes, per policy. */
export function Expected() {
  const { book, checks } = useChecks();
  const rows = expectedRows(book, checks);
  return (
    <FilterList title={W.expectedTitle}
      lede={"What each insurer owes the broker on every policy: the net " +
        "premium times the insurer's rate for that line, and what the " +
        "October statement paid."}
      crumbs={[HOME_CRUMB]} rows={rows} rowKey={(r) => r.x.id}
      searchText={(r) => `${r.x.policyNo} ${r.insurerName}`}
      rowHref={(r) => href("expected", r.x.id)}
      segments={[
        { id: "all", label: W.all, match: () => true },
        { id: "oct", label: W.october, match: (r) =>
          r.status !== "other_month" },
        { id: "gap", label: W.toLook, match: (r) =>
          r.status !== "matched" && r.status !== "other_month" }]}
      columns={[
        { key: "p", label: W.policy, render: (r: ExpectedRow) =>
          <span>{r.x.policyNo}</span> },
        { key: "i", label: W.insurer, render: (r) => r.insurerName },
        { key: "k", label: W.line, render: (r) => LINE_WORD[r.x.kind] },
        { key: "m", label: W.rate, end: true, render: (r) =>
          rateText(r.x.rateBps) },
        { key: "e", label: W.expected, end: true, render: (r) =>
          <Money value={r.x.expectedFils} size="sm" /> },
        { key: "r", label: W.received, end: true, render: (r) =>
          r.received === null ? "–"
            : <Money value={r.received} size="sm" /> },
        { key: "s", label: W.status, render: (r) => <StatusPill
          tone={TONE(r.status)}>{WORD(r.status)}</StatusPill> }]}
      empty="No commission is expected." />
  );
}

/** `#/broker-commissions/expected/<id>`: the working for one line. */
export function ExpectedPage(p: { id: string }) {
  const { book, checks } = useChecks();
  const r = expectedRows(book, checks).find((x) => x.x.id === p.id);
  if (r === undefined) return <Outside />;
  const insurer = book.insurers.find((i) => i.id === r.x.insurerId)!;
  return (
    <RecordTabs title={r.x.policyNo}
      lede={`${LINE_WORD[r.x.kind]} with ${insurer.name}.`}
      crumbs={[HOME_CRUMB, { label: W.expectedTitle,
        href: href("expected") }]}
      status={{ word: WORD(r.status), tone: TONE(r.status) }}
      stats={[
        { label: W.expected, value: <Explainable explanation={expectedWhy(
          r.x, insurer)}><Money value={r.x.expectedFils} size="md" signed />
        </Explainable> },
        { label: W.received, value: r.received === null ? "–"
          : <Money value={r.received} size="md" signed /> }]}
      tabs={[{ id: "about", label: W.about, render: () => (
        <KeyValues items={[
          { label: W.insurer, value: insurer.name },
          { label: W.month, value: r.x.month },
          { label: W.netPremium, value: <Money value={r.x.basisFils}
            size="sm" signed /> },
          { label: W.rateOnFile, value: rateText(r.x.rateBps) }]} />) }]} />
  );
}
