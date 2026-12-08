import { formatAed, type Fils } from "@payroll/engine";
import { brokerBook } from "../broker-quotes/source";
import { useBook } from "../broker-book/hook";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../pay/parts";
import { FilterList, StatusPill } from "../ui/templates";
import { expectedCommission } from "./commission";
import { knownPeople, personalLink } from "./known";
import { quoteHref } from "./link";
import { seenOf } from "./seen";
<<<<<<< HEAD
import { inBook } from "./mine";
=======
import { SEEDED_JOURNEYS } from "./seed";
>>>>>>> origin/claude/broker-int
import { journeysOf } from "./state";
import type { Journey } from "./types";
import { useSay } from "./words";
import s from "./funnel.module.css";

const aed = (n: number | bigint): string => formatAed(BigInt(n) as Fils);
const dash = (x: string): string => x === "" ? "-" : x;
const SEATS = ["gm", "manager", "employee"];

/**
 * `#/broker/online-quotes`: the visitors who began an online quote.
 * "Quotes not finished" (saved, not paid: the handler has a follow-up)
 * and "Bought online" (the policy was issued; the desk, the premium
 * book and the client's app show it). The quote links of the line are
 * here so a presenter can open one.
 */
export function Unfinished(_p: ViewProps) {
  const say = useSay();
  const { lang } = useLocale();
  const { state } = useDemo();
  const { book: mine } = useBook();
  if (!SEATS.includes(state.role) || state.clientId !== null ||
    state.readOnly) return <Outside />;
<<<<<<< HEAD
  // A salesperson reads only the buyers given to them; one nobody has
  // been given is the manager's (broker-book, OB2).
  const rows = journeysOf(state.brokerFunnel).filter((j) =>
    (j.status !== "open" || j.step !== "about") &&
    inBook(mine, state.crm.leads, j)).reverse();
=======
  // Newest first: the store's own journeys, then the seeded visitors
  // (who began before the demo's store did).
  const rows = [...journeysOf(state.brokerFunnel).filter((j) =>
    j.status !== "open" || j.step !== "about").reverse(),
  ...SEEDED_JOURNEYS.slice().reverse()];
>>>>>>> origin/claude/broker-int
  const people = knownPeople(state).filter((p) =>
    !p.leadId.startsWith("b-lead-fn-") && (mine.all ||
      mine.owns(state.crm.leads.find((l) => l.id === p.leadId)?.owner)))
    .slice(0, 4);
  const book = brokerBook();
  const seg = (id: string, label: string,
    match: (j: Journey) => boolean) => ({ id, label, match });
  return (
    <FilterList title={say("staff.title")} lede={say("staff.lede")}
      rows={rows} rowKey={(j) => j.id}
      segments={[seg("unfinished", say("staff.unfinished"), (j) =>
        j.status !== "paid"),
      seg("bought", say("staff.finished"), (j) => j.status === "paid")]}
      searchText={(j) => `${j.about.name} ${j.id} ${j.policyNo ?? ""}`}
      searchPlaceholder="Search by name or policy"
      meta={(
        <div className={s["links"]}>
          <strong>{say("staff.links")}</strong>
          <span className={s["linkRow"]}>
            <a href={quoteHref("motor")}>{say("staff.open")}</a>
            <span className={s["help"]}>{say("staff.openText")}</span>
          </span>
          {people.map((p) => (
            <span key={p.leadId} className={s["linkRow"]}>
              <a href={quoteHref(personalLink(p))}>
                {say("staff.personal", { name: p.name })}</a>
            </span>))}
          <span className={s["help"]}>{say("staff.followHint")}</span>
        </div>)}
      columns={[
        { key: "w", label: say("staff.col.who"), render: (j) =>
          j.about.name === "" ? j.id : j.about.name },
        { key: "s", label: say("staff.col.started"), render: (j) =>
          <>{formatDate(j.startedOn, lang)} <StatusPill tone={j.status ===
            "paid" ? "done" : "warn"}>{j.status === "paid"
              ? say("staff.finished") : say("staff.unfinished")}
          </StatusPill></> },
        { key: "v", label: say("staff.col.car"), render: (j) =>
          dash(seenOf(j).car) },
        { key: "r", label: say("staff.col.step"), render: (j) =>
          say(`step.${j.step}`) },
        { key: "i", label: say("staff.col.insurer"), render: (j) =>
          dash(j.insurerName === "" ? seenOf(j).cheapestInsurer
            : j.insurerName) },
        { key: "m", label: say("staff.col.cheapest"), end: true,
          render: (j) => {
            const c = seenOf(j).cheapestFils;
            return c === null ? "-" : aed(c);
          } },
        { key: "t", label: say("staff.col.total"), end: true,
          render: (j) => j.totalFils === 0 ? "-" : aed(j.totalFils) },
        { key: "p", label: say("staff.col.policy"), render: (j) =>
          j.policyNo ?? "-" },
        { key: "c", label: say("staff.commission"), end: true,
          render: (j) => j.status === "paid"
            ? aed(expectedCommission(book, j)) : "-" },
      ]}
      empty={say("staff.none")} />);
}
