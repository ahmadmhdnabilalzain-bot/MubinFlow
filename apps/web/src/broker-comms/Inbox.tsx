import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { FilterList, type ListColumn, type ListSegment }
  from "../ui/templates";
import { useBrokerBook } from "./book";
import s from "./comms.module.css";
import { CHANNEL_WORD, latestByClient, allRows, type TimelineRow }
  from "./timeline";
import { EN } from "./words";

interface InboxRow {
  clientId: string;
  name: string;
  segment: string;
  last: TimelineRow;
  count: number;
}

/**
 * The broker's inbox: one row per client, the newest contact first. A
 * row opens that client's conversation. Every channel shown is
 * simulated (the page says so).
 */
export function Inbox() {
  const { lang } = useLocale();
  const { state } = useDemo();
  const book = useBrokerBook();
  const rows = useMemo((): InboxRow[] => {
    const latest = latestByClient(allRows(book.messages,
      state.brokerSent));
    return book.clients.flatMap((c): InboxRow[] => {
      const got = latest.get(c.id);
      return got === undefined ? [] : [{ clientId: c.id, name: c.name,
        segment: c.kind === "company" ? "Company" : "Person",
        last: got.last, count: got.count }];
    }).sort((a, b) => (a.last.at < b.last.at ? 1 : a.last.at > b.last.at
      ? -1 : 0));
  }, [book, state.brokerSent]);

  const segments: ListSegment<InboxRow>[] = (["whatsapp", "sms", "email",
    "call"] as const).map((ch) => ({ id: ch, label: CHANNEL_WORD[ch],
    match: (r: InboxRow) => r.last.channel === ch }));

  const columns: ListColumn<InboxRow>[] = [
    { key: "c", label: EN.colClient, render: (r) => (
      <span>{r.name}<small className={s.note}> {r.segment}</small></span>
    ) },
    { key: "l", label: EN.colLast, render: (r) => (
      <span className={s.sub}>{CHANNEL_WORD[r.last.channel]}:{" "}
        {r.last.summary}</span>
    ) },
    { key: "w", label: EN.colWhen, render: (r) =>
      `${formatDate(r.last.day, lang)} ${r.last.time}` },
    { key: "n", label: EN.colCount, end: true, render: (r) =>
      String(r.count) },
  ];

  return (
    <FilterList title={EN.inboxTitle} lede={EN.inboxLede}
      meta={<p className={s.demo}>{EN.demo}</p>}
      rows={rows} rowKey={(r) => r.clientId} segments={segments}
      summary={[]}
      searchText={(r) => `${r.name} ${r.last.summary}`}
      rowHref={(r) => `#/broker-comms/client/${r.clientId}`}
      columns={columns} empty={EN.inboxEmpty} />
  );
}
