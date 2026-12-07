import { useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { StatusChip } from "../ui/kit";
import { FilterList } from "../ui/templates";
import { clientRows, producersOf, type ClientRow } from "./model";
import { brokerBook } from "./source";
import { useOnlineBook } from "../broker-funnel/health/useBook";
import { useWords } from "./words";
import s from "./clients.module.css";

/** `#/broker/clients`: every client, searchable and filterable. */
export function ClientList() {
  const say = useWords();
  const [producer, setProducer] = useState("all");
  const book = useOnlineBook(brokerBook());
  const { state } = useDemo();
  const all = useMemo(() => clientRows(book, state.bkPrem),
    [book, state.bkPrem]);
  const rows = producer === "all" ? all
    : all.filter((r) => r.client.producer === producer);
  return (
    <FilterList<ClientRow>
      title={say("title")} lede={say("lede")}
      columns={[
        { key: "who", label: say("col.client"), render: (r) => (
          <span className={s.cell}>{r.client.name}
            <small>{r.client.kind === "company" ? say("kind.company")
              : say("kind.person")}, {r.client.emirate}</small></span>) },
        { key: "cover", label: say("col.cover"), render: (r) => (
          r.lines.length === 0 ? say("none")
            : r.lines.map((l) => say(l === "motor" ? "seg.motor"
              : "seg.medical")).join(", ")) },
        { key: "next", label: say("col.next"), render: (r) =>
          r.nextEnd ?? say("none") },
        { key: "due", label: say("col.due"), end: true, render: (r) =>
          r.pastDue === null ? say("none") : (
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
              <option key={p} value={p}>{p}</option>))}
          </select>
        </label>)}
      empty={say("empty")} />
  );
}

