import { Money } from "../ui/Money";
import { FilterList } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { inCover, type CensusRow } from "./census";
import s from "./group-medical.module.css";
import type { GmStatus } from "./state";
import { Tabs } from "./Tabs";
import type { GroupCompany } from "./source";
import { say } from "./words";

/** The census table: members, dependants, age band, ID and visa dates. */
export function Census(p: { c: GroupCompany; rows: CensusRow[];
  today: string;
  /** Members in cover, as the figures above say it. */
  inCover: number;
  /** The state of each member's endorsement made in this session. */
  states: ReadonlyMap<string, GmStatus>;
  summary: { label: string; value: React.ReactNode }[] }) {
  const { lang } = useLocale();
  const day = (d: string | null): string =>
    d === null ? "-" : formatDate(d, lang);
  const word = (r: CensusRow): string => {
    const st = p.states.get(r.id);
    return st === undefined ? "" : ` (${say(`state.${st}`)})`;
  };
  const status = (r: CensusRow): string =>
    (r.leftOn !== null && r.leftOn <= p.today
      ? say("status.left", { date: day(r.leftOn) })
      : r.joinedOn > p.today ? say("status.waiting", { date:
        day(r.joinedOn) })
        : r.changed === "added" ? say("status.added", { date:
          day(r.joinedOn) }) : say("status.cover")) + word(r);
  return (
    <FilterList title={p.c.client.name} lede={say("demo")}
      state={{ word: say("census.heading", { n: p.inCover }) }}
      count={p.inCover}
      back={{ label: say("back"), href: "#/broker-group-medical" }}
      meta={<div className={s.stack0}>
        <p className={s.facts}>{p.summary.map((x) => (
          <span key={x.label}>{x.label}: <strong>{x.value}</strong></span>))}
        </p>
        <Tabs companyId={p.c.client.id} tab="census" /></div>}
      rows={p.rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.name} ${r.relation} ${r.emirate}`}
      segments={[
        { id: "all", label: say("seg.all"), match: () => true },
        { id: "cover", label: say("status.cover"),
          match: (r) => inCover(r, p.today) },
        { id: "dep", label: say("stat.dependants"),
          match: (r) => r.relation !== "employee" },
        { id: "gone", label: say("seg.left"),
          match: (r) => r.leftOn !== null },
      ]}
      columns={[
        { key: "n", label: say("col.name"), render: (r: CensusRow) => (
          <span className={s.cell}>{r.name}
            <small>{say(`relation.${r.relation}`)}, {r.emirate}</small>
          </span>) },
        { key: "a", label: say("col.age"), render: (r) => r.ageBand },
        { key: "e", label: say("col.eid"),
          render: (r) => r.emiratesIdMasked },
        { key: "v", label: say("col.visa"),
          render: (r) => day(r.visaExpiry) },
        { key: "s", label: say("col.status"), render: status },
        { key: "p", label: say("col.premium"), end: true,
          render: (r) => <Money value={r.annualPremiumFils}
            size="sm" /> },
      ]}
      empty={say("hist.none")} />
  );
}
