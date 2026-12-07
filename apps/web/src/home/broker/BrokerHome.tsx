import { useDemo } from "../../demo/state";
import { formatLongDay, formatNumber } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { areasFor } from "../../nav/registry";
import { seatOf } from "../../nav/seats";
import { SectionHeader, StatTile } from "../../ui/kit";
import { isBrokerCompany } from "../../broker-client/viewer";
import { NewLeads } from "../../broker-book/NewLeads";
import { Inbox } from "../inbox/Inbox";
import { useFacts } from "./facts";
import { areaHref, GROUPS_FOR, sentenceFor, type BrokerSeat }
  from "./groups";
import { W } from "./words";
import self from "../Self.module.css";
import s from "./broker.module.css";

/**
 * The seat a broker company's Home is for, or null for a seat that keeps
 * its own Home (HR, IT) and for every other company. The back office is
 * the employee seat with the finance officer or accountant grant.
 */
export function brokerSeatOf(state: { role: string;
  seatGrants: readonly string[] }): BrokerSeat | null {
  if (!isBrokerCompany()) return null;
  if (state.role === "gm") return "gm";
  if (state.role === "manager") return "manager";
  if (state.role !== "employee") return null;
  return state.seatGrants.some((g) => g === "finance_officer" ||
    g === "accountant") ? "back-office" : "handler";
}

/**
 * The broker Home (J1): what the seat should know first, as one
 * sentence, then tiles in plain groups. Every tile is a figure from the
 * sample book or the modules' live stores and opens the page it is made
 * on; a tile whose page the seat may not open is left out.
 */
export function BrokerHome(p: { seat: BrokerSeat }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const f = useFacts();
  const reach = new Set(areasFor(seatOf(state)).map((a) => a.id));
  const groups = GROUPS_FOR[p.seat](f).map((g) => ({ ...g,
    tiles: g.tiles.filter((x) => reach.has(x.area) &&
      areaHref(x.area) !== null) })).filter((g) => g.tiles.length > 0);
  let rise = 0;
  return (
    <div className={self.page} data-testid="broker-home"
      data-seat={p.seat}>
      <header className={self.lead}>
        <p className={self.date}>{t("home.dateLine", {
          date: formatLongDay(f.today, lang),
          company: data.companyName[lang] })}</p>
        <h1 className={self.sentence}>{sentenceFor(p.seat, f)}</h1>
        <p className={self.date}>{W.seatHeading[p.seat]}. {W.demo}</p>
      </header>
      {groups.map((g) => {
        const id = `bh-${g.id}`;
        return (
          <section key={g.id} aria-labelledby={id} className={s.group}>
            <SectionHeader id={id} title={g.title} />
            <div className={s.tiles}>
              {g.tiles.map((x) => (
                <StatTile key={x.id} label={x.label}
                  value={typeof x.value === "number"
                    ? formatNumber(x.value, lang) : x.value}
                  sub={x.sub} icon={x.icon} tone={x.tone}
                  href={areaHref(x.area) ?? undefined}
                  rise={rise++} />
              ))}
            </div>
          </section>
        );
      })}
      {(p.seat === "manager" || p.seat === "gm") && (
        <NewLeads leads={state.crm.leads} />)}
      <p className={self.date}>{W.foot}</p>
      <Inbox />
    </div>
  );
}
