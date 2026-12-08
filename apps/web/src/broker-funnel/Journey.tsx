import { useMemo, type ReactNode } from "react";
import type { ViewProps } from "../kernel/ui";
import { useDemo } from "../demo/state";
import { isBrokerCompany } from "../broker-client/viewer";
import { PropertyRequest } from "../broker-property/Request";
import { FleetRequest, GroupMedicalRequest } from "./corporate";
import { HealthJourney } from "./health/HealthJourney";
import { HomeJourney } from "./home/HomeJourney";
import { MotorJourney } from "./MotorJourney";
import { campaignPeople } from "../broker-campaigns/links";
import { useClientView } from "../broker-client/useClientView";
import { firstName, knownPeople, prefillOf, type Prefill } from "./known";
import { QUOTE_LINES, type QuoteLine } from "./link";
import { useSay } from "./words";
import s from "./funnel.module.css";

/**
 * `#/get-quote/<line | token>`: the public quote journey, opened from
 * a campaign message with no account. An open link names a line of
 * cover; a personal link is a token that belongs to one lead (their
 * name and mobile are filled in). Anything else is "This link is not
 * available". A line whose journey is not built yet says so plainly.
 */
function Page(p: { children: ReactNode; motor?: boolean;
  who?: string | undefined }) {
  const say = useSay();
  const { data } = useDemo();
  // The broker's own name and the way back to its start screen; the
  // bank's page keeps the plain bar it always had.
  const broker = isBrokerCompany();
  // A signed-in client came from their app: back goes to it, not to
  // the start screen.
  const own = useDemo().state.clientId !== null;
  return (
    <div className={s["page"]}>
      <header className={s["head"]}>
        <p className={s["brand"]}>
          {broker && <span className={s["firm"]}>
            {data.companyName.en}{" "}</span>}
          {say(p.motor === true ? "brand" : "brand.all")}</p>
        {broker && (
          own ? (
            <a className={s["back"]} href="#/client">
              {say("back.account")}</a>
          ) : (
            <a className={s["back"]} href="#/">{say("back.start")}</a>
          ))}
        {p.who !== undefined && (
          <p className={s["welcome"]} data-welcome>
            {say("welcome", { name: firstName(p.who) })}</p>)}
      </header>
      {p.children}
    </div>);
}

function Panel(p: { title: string; text: string }) {
  return (
    <main className={s["main"]}>
      <h1 className={s["title"]}>{p.title}</h1>
      <p className={s["lede"]}>{p.text}</p>
    </main>);
}

/** A signed-in client opening a line of cover: their own name, mobile
 * and email are filled in (a company contact has no personal form).
 * No lead and no campaign, so nothing is counted anywhere. */
function useOwnPrefill(line: QuoteLine | null): Prefill | null {
  const { state } = useDemo();
  const view = useClientView();
  const me = view?.people.find((x) => x.id === view.scope.clientId);
  const name = me?.name;
  const phone = me?.phone ?? "";
  const email = me?.email ?? "";
  const mine = state.contactId === null && line !== null &&
    name !== undefined;
  return useMemo(() => !mine || line === null || name === undefined
    ? null : { leadId: state.clientId ?? "", campaignId: null, line,
      about: { name, mobile: phone, email } },
  [mine, line, name, phone, email, state.clientId]);
}

export function Journey(p: ViewProps) {
  const say = useSay();
  const { state } = useDemo();
  const key = p.rest[0] ?? "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const people = useMemo(() => knownPeople(state), [state.crm]);
  const open = (QUOTE_LINES as readonly string[]).includes(key)
    ? key as QuoteLine : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sent = useMemo(() => campaignPeople(state),
    [state.brokerCampaigns]);
  const mine = useOwnPrefill(open);
  const pre = open === null ? prefillOf(key, people, sent) : mine;
  const line: QuoteLine | null = open ?? pre?.line ?? null;
  if (line === null) {
    return <Page><Panel title={say("nolink.title")}
      text={say("nolink.text")} /></Page>;
  }
  if (line === "motor") {
    return (
      <Page motor who={pre?.about.name}>
        <MotorJourney link={key} pre={pre} /></Page>);
  }
  // The company requests (CO1) open from the same route, no sign-in.
  if (line === "fleet") return <Page><FleetRequest link={null} /></Page>;
  if (line === "group-medical") {
    return <Page><GroupMedicalRequest link={null} /></Page>;
  }
  if (line === "property") return <Page><PropertyRequest /></Page>;
  if (line === "health") {
    return (
      <Page who={pre?.about.name}>
        <HealthJourney pre={pre} /></Page>);
  }
  if (line === "home") {
    return (
      <Page who={pre?.about.name}>
        <HomeJourney pre={pre} /></Page>);
  }
  return <Page><Panel title={say("soon.title")}
    text={say("soon.text")} /></Page>;
}
