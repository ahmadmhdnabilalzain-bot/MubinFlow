import { useMemo, type ReactNode } from "react";
import type { ViewProps } from "../kernel/ui";
import { useDemo } from "../demo/state";
import { FleetRequest, GroupMedicalRequest } from "./corporate";
import { HealthJourney } from "./health/HealthJourney";
import { MotorJourney } from "./MotorJourney";
import { campaignPeople } from "../broker-campaigns/links";
import { knownPeople, prefillOf } from "./known";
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
function Page(p: { children: ReactNode; motor?: boolean }) {
  const say = useSay();
  return (
    <div className={s["page"]}>
      <header className={s["head"]}>
        <p className={s["brand"]}>
          {say(p.motor === true ? "brand" : "brand.all")}</p>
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
  const pre = open === null ? prefillOf(key, people, sent) : null;
  const line: QuoteLine | null = open ?? pre?.line ?? null;
  if (line === null) {
    return <Page><Panel title={say("nolink.title")}
      text={say("nolink.text")} /></Page>;
  }
  if (line === "motor") {
    return <Page motor><MotorJourney link={key} pre={pre} /></Page>;
  }
  // The company requests (CO1) open from the same route, no sign-in.
  if (line === "fleet") return <Page><FleetRequest link={null} /></Page>;
  if (line === "group-medical") {
    return <Page><GroupMedicalRequest link={null} /></Page>;
  }
  if (line === "health") return <Page><HealthJourney link={null} /></Page>;
  return <Page><Panel title={say("soon.title")}
    text={say("soon.text")} /></Page>;
}
