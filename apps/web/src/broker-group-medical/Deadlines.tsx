import { FilterList } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { NEAR_DAYS, type Deadline } from "./census";
import s from "./group-medical.module.css";
import { Tabs } from "./Tabs";
import type { GroupCompany } from "./source";
import { say } from "./words";

/** Members whose cover, visa or Emirates ID date is near. Names the
 * emirate; never an authority or a fine. */
export function Deadlines(p: { c: GroupCompany; rows: Deadline[] }) {
  const { lang } = useLocale();
  const when = (d: number): string => d < 0
    ? say(d === -1 ? "dl.past.one" : "dl.past", { n: -d })
    : d === 0 ? say("dl.today")
      : say(d === 1 ? "dl.in.one" : "dl.in", { n: d });
  const note = (d: Deadline): string => d.kind === "visa"
    ? say("dl.note.visa", { emirate: d.emirate })
    : d.kind === "cover" ? say("dl.note.cover") : say("dl.note.eid");
  const what = (d: Deadline): string => say(d.kind === "cover"
    ? "dl.cover" : d.kind === "visa" ? "dl.visa" : "dl.eid");
  return (
    <FilterList title={p.c.client.name}
      lede={say("dl.title", { days: NEAR_DAYS })}
      back={{ label: say("back"), href: "#/broker-group-medical" }}
      meta={<Tabs companyId={p.c.client.id} tab="dates" />}
      rows={p.rows} rowKey={(d) => `${d.memberId}:${d.kind}`}
      searchText={(d) => `${d.name} ${what(d)} ${d.emirate}`}
      segments={[
        { id: "all", label: say("seg.all"), match: () => true },
        { id: "cover", label: say("dl.cover"),
          match: (d) => d.kind === "cover" },
        { id: "visa", label: say("dl.visa"),
          match: (d) => d.kind === "visa" },
        { id: "eid", label: say("dl.eid"),
          match: (d) => d.kind === "emirates-id" },
      ]}
      columns={[
        { key: "m", label: say("dl.col.member"), render: (d: Deadline) => (
          <span className={s.cell}>{d.name}<small>{note(d)}</small>
          </span>) },
        { key: "w", label: say("dl.col.what"), render: what },
        { key: "o", label: say("dl.col.on"), render: (d) =>
          formatDate(d.on, lang) },
        { key: "d", label: say("dl.col.left"), end: true,
          render: (d) => when(d.days) },
      ]}
      empty={say("dl.none", { days: NEAR_DAYS })} />
  );
}
