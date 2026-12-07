import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { buttonClass } from "../ui/Button";
import { Money } from "../ui/Money";
import { FilterList, type ListColumn } from "../ui/templates";
import { funnelOf, type Funnel } from "./results";
import { useBook, useCampaigns } from "./hooks";
import s from "./campaigns.module.css";
import { CHANNEL_WORD, EN, GOAL_WORD } from "./words";

interface Row { id: string; name: string; goal: string; channel: string;
  sentOn: string; f: Funnel }

/**
 * The campaigns and what each brought in: one row per campaign, the
 * newest first, with the steps of the quote journey as counts. A row
 * opens that campaign's results. The page says nothing was really sent.
 */
export function CampaignList() {
  const { lang } = useLocale();
  const { state } = useDemo();
  const book = useBook();
  const all = useCampaigns(book);
  const rows = useMemo((): Row[] => all.map((c) => ({
    id: c.record.id, name: c.record.name,
    goal: GOAL_WORD[c.record.goal], channel: CHANNEL_WORD[c.record.channel],
    sentOn: c.record.sentOn,
    f: funnelOf(c.record, state.brokerCampaignEvents, c.seed) }))
    .sort((a, b) => (a.sentOn < b.sentOn ? 1 : a.sentOn > b.sentOn ? -1
      : a.id < b.id ? 1 : -1)),
  [all, state.brokerCampaignEvents]);
  const n = (v: number): string => String(v);
  const columns: ListColumn<Row>[] = [
    { key: "n", label: EN.colName, render: (r) => (
      <span><strong>{r.name}</strong>
        <small className={s.note}> {r.goal} · {r.channel} ·{" "}
          {formatDate(r.sentOn, lang)}</small></span>) },
    { key: "s", label: EN.colSent, end: true,
      render: (r) => n(r.f.counts.sent) },
    { key: "o", label: EN.colOpened, end: true,
      render: (r) => n(r.f.counts.opened) },
    { key: "t", label: EN.colStarted, end: true,
      render: (r) => n(r.f.counts.started) },
    { key: "q", label: EN.colQuotes, end: true,
      render: (r) => n(r.f.counts.quotes) },
    { key: "b", label: EN.colBought, end: true,
      render: (r) => n(r.f.counts.bought) },
    { key: "w", label: EN.colWon, end: true,
      render: (r) => <Money value={r.f.premium} size="sm" /> },
  ];
  return (
    <FilterList title={EN.title} lede={EN.lede}
      meta={<p className={s.demo}>{EN.demo}</p>}
      actions={<a className={buttonClass("primary")}
        href="#/broker-campaigns/new">{EN.newCampaign}</a>}
      rows={rows} rowKey={(r) => r.id} summary={[]}
      searchText={(r) => `${r.name} ${r.goal} ${r.channel}`}
      searchPlaceholder={EN.searchLabel}
      rowHref={(r) => `#/broker-campaigns/${r.id}`}
      columns={columns} empty={EN.empty} />
  );
}
