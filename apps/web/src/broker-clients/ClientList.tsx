import { useMemo, useState } from "react";
import { useBook } from "../broker-book/hook";
import { useDemo } from "../demo/state";
import { dayWords, slotWord } from "../broker-links/text";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { StatusChip } from "../ui/kit";
import { FilterList } from "../ui/templates";
import { clientRows, producersOf, type ClientRow } from "./model";
import { useClientsBook } from "./live";
import { useWords } from "./words";
import s from "./clients.module.css";

/** `#/broker/clients`: every client, searchable and filterable. */
export function ClientList() {
  const say = useWords();
  const { lang } = useLocale();
  const [producer, setProducer] = useState("all");
  const book = useClientsBook();
  const own = !useBook().book.all;
  const { state } = useDemo();
  const all = useMemo(() => clientRows(book, state.bkPrem),
    [book, state.bkPrem]);
  const rows = producer === "all" ? all
    : all.filter((r) => r.client.producer === producer);
  return (
    <FilterList<ClientRow>
      title={say("title")}
      lede={say(own ? "lede.own" : "lede")}
      columns={[
        { key: "who", label: say("col.client"), render: (r) => (
          <span className={s.cell}>{r.client.name}
            <small>{r.client.kind === "company" ? say("kind.company")
              : say("kind.person")}, {r.client.emirate}</small></span>) },
        { key: "cover", label: say("col.cover"), render: (r) => (
          r.lines.length === 0 ? <span className={s.quiet}>
            {say("no.cover")}</span>
            : r.lines.map((l) => say(l === "motor" ? "seg.motor"
              : l === "home" ? "seg.home" : "seg.medical")).join(", ")) },
        { key: "next", label: say("col.next"), render: (r) =>
          r.nextEnd === null ? <Dash say={say} />
            : dayWords(r.nextEnd, lang) },
        { key: "due", label: say("col.due"), end: true, render: (r) =>
          r.pastDue === null ? <Dash say={say} /> : (
            <span><StatusChip tone="critical">{say("seg.pastdue")}
            </StatusChip> <Money value={r.pastDue} size="sm" /></span>) },
      ]}
      rows={rows} rowKey={(r) => r.client.id}
      searchText={(r) => `${r.client.name} ${r.client.phone} ` +
        `${r.client.email} ${r.client.id}`}
      searchPlaceholder={say("search")}
      rowHref={(r) => `#/broker/clients/${r.client.id}`}
      avatar={(r) => ({ id: r.client.id, name: r.client.name })}
      segments={[
        { id: "all", label: say("seg.all"), match: () => true },
        { id: "motor", label: say("seg.motor"),
          match: (r) => r.lines.includes("motor") },
        { id: "medical", label: say("seg.medical"),
          match: (r) => r.lines.includes("medical") },
        { id: "renewal", label: say("seg.renewal"),
          match: (r) => r.renewalDue },
        { id: "pastdue", label: say("seg.pastdue"),
          match: (r) => r.pastDue !== null },
      ]}
      filters={(
        <label className={s.filters}>{say("producer")}
          <select className={s.select} value={producer}
            onChange={(e) => setProducer(e.target.value)}>
            <option value="all">{say("producer.all")}</option>
            {producersOf(book).map((p) => (
              <option key={p} value={p}>{slotWord(p)}</option>))}
          </select>
        </label>)}
      empty={say("empty")} />
  );
}


/** A quiet "nothing here": a dash that still reads "None" aloud. */
function Dash(p: { say: ReturnType<typeof useWords> }) {
  return <span className={s.quiet} aria-label={p.say("none")}>-</span>;
}
