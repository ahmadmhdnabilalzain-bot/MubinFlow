import { useState, type ReactNode } from "react";
import { PRODUCT_NAME } from "../brand";
import { useDemo, type Role } from "../demo/state";
import { type SignedIn } from "../demo/sign-in";
import { syncRoute } from "../demo/route";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { Card } from "../ui/kit";
import { IconChip } from "../ui/kit/IconChip";
import { Briefcase, Building2, UserRound,
  type LucideIcon } from "../ui/kit/icons";
import { SmsCodeStep } from "../shell/SmsCodeStep";
import { useSignInGate } from "../shell/sign-in-gate";
import type { SignInMethod } from "../shell/sign-in-policy";
import { Wordmark } from "../shell/Wordmark";
import { useLocale } from "../i18n/LocaleProvider";
import { brokerBook, companyContactsOffered } from "../broker-client/viewer";
import { SignIn } from "../shell/SignIn";
import {
  COMPANY_JOURNEYS, CUSTOMERS, DOORS, JOURNEYS, contactSignIn,
  customerSignIn, journeyReady,
  staffSeats, type DoorId,
} from "./start";
import { useStart, type StartKey } from "./words";
import s from "./start.module.css";

const ICON: Record<DoorId, LucideIcon> = {
  customer: UserRound, company: Building2, brokerage: Briefcase,
};

const DOOR_WORD: Record<DoorId, [StartKey, StartKey]> = {
  customer: ["door.customer", "door.customer.line"],
  company: ["door.company", "door.company.line"],
  brokerage: ["door.brokerage", "door.brokerage.line"],
};

type View = DoorId | "all" | null;

/**
 * The first screen of the broker company: three doors (customer,
 * company, brokerage), then the people behind each. Choosing a person
 * is the same sign-in as the sign-in page (the gate), so every seat
 * sees what it always saw; "Switch view" in a dashboard signs out and
 * comes back here. Shown only by App.tsx (start.ts `startScreenShows`).
 */
export function StartScreen(p: { onSignedIn(role: Role): void }) {
  const say = useStart();
  const { lang } = useLocale();
  const { data } = useDemo();
  const gate = useSignInGate();
  const [view, setView] = useState<View>(null);
  const [pending, setPending] = useState<{ method: SignInMethod;
    who: SignedIn } | null>(null);
  const enter = (method: SignInMethod, who: SignedIn,
    verified = false): void => {
    const out = gate.enter(method, who, verified);
    if (out.kind === "code-step") setPending({ method, who });
    else {
      setPending(null);
      if (out.kind === "signed-in") {
        // The new seat starts at its own Home, not at the last seat's page.
        history.replaceState(null, "", `${location.pathname}${
          location.search}#/home`);
        syncRoute();
        p.onSignedIn(who.role);
      }
    }
  };
  if (pending !== null) {
    return (
      <main className={s.page}>
        <div className={s.inner}>
          <SmsCodeStep onVerified={() => enter(pending.method,
            pending.who, true)} onBack={() => setPending(null)} />
        </div>
      </main>
    );
  }
  if (view === "all") return <SignIn onSignedIn={p.onSignedIn}
    onBack={() => setView("brokerage")} />;
  const back = (
    <button type="button" className={s.back} onClick={() => setView(null)}>
      <Icon name="chevronEnd" size={16} />{say("back")}</button>);
  const person = (key: string, who: SignedIn, name: string, personId:
    string, role: string, line: string) => (
    <Card key={key} as="li" pad="none">
      <button type="button" className={s.card}
        onClick={() => enter("face", who)}>
        <Avatar id={personId} name={name} size="md" />
        <span className={s.text}>
          <span className={s.name}>
            <span className="visually-hidden">{say("signInAs")} </span>
            {name}<span className="visually-hidden">, </span></span>
          <span className={s.role}>{role}</span>
          <span className={s.line}>{line}</span>
        </span>
        <Icon name="chevronEnd" size={18} />
      </button>
    </Card>);
  const frame = (title: string, lede: string, body: ReactNode) => (
    <main className={s.page}>
      <div className={s.inner}>
        {back}
        <h1 className={s.title}>{title}</h1>
        <p className={s.lede}>{lede}</p>
        {body}
        <p className={s.demo} role="note">{say("demo")}</p>
      </div>
    </main>);
  if (view === "customer") {
    return frame(say("customer.title"), say("customer.lede"),
      <ul className={s.list}>
        {CUSTOMERS.map((c) => c.clientId === null ? (
          <Card key={c.id} as="li" pad="md">
            <p className={s.name}>{c.name}</p>
            <p className={s.line}>{c.line}</p>
            <div className={s.links}>
              {JOURNEYS.map((j) => journeyReady(j.hash) ? (
                <a key={j.id} className={s.link} href={j.hash}>{j.name}</a>
              ) : (
                <span key={j.id} className={s.soon}>
                  {j.name}: {say("soon")}</span>))}
            </div>
          </Card>
        ) : person(c.id, customerSignIn(c.clientId), c.name, c.clientId,
          "", c.line))}
      </ul>);
  }
  if (view === "company") {
    const company = (id: string): string => brokerBook().clients.find((c) =>
      c.id === id)?.name ?? id;
    return frame(say("company.title"), say("company.lede"), <>
      <ul className={s.list}>
        {companyContactsOffered().map((c) => person(c.id,
          contactSignIn(c.companyId, c.id), c.name, c.id, c.job,
          `${company(c.companyId)}. ${say("company.sees")}`))}
      </ul>
      <p className={s.demo} data-testid="company-roles-note">
        {say("company.note")}</p>
      <p className={s.lede}>{say("company.new")}</p>
      <div className={s.links} data-testid="company-quotes">
        {COMPANY_JOURNEYS.map((j) => journeyReady(j.hash) ? (
          <a key={j.id} className={s.link} href={j.hash}>{j.name}</a>
        ) : (
          <span key={j.id} className={s.soon}>
            {j.name}: {say("soon")}</span>))}
      </div></>);
  }
  if (view === "brokerage") {
    return frame(say("brokerage.title"), say("brokerage.lede"),
      <>
        <ul className={s.list}>
          {staffSeats(data).map((x) => person(x.key, x.who,
            data.employee(x.personId).name[lang], x.personId, x.seat,
            x.sees))}
        </ul>
        <button type="button" className={s.more}
          onClick={() => setView("all")}>{say("brokerage.more")}</button>
      </>);
  }
  return (
    <main className={s.page}>
      <div className={s.inner}>
        <div className={s.brand}>
          <Wordmark label={PRODUCT_NAME[lang]} height={20} />
        </div>
        <h1 className={s.title}>
          {say("title", { company: data.companyName[lang] })}</h1>
        <p className={s.lede}>{say("lede")}</p>
        <ul className={s.doors}>
          {DOORS.map((d) => (
            <Card key={d} as="li" pad="none">
              <button type="button" className={s.door}
                onClick={() => setView(d)}>
                <IconChip icon={ICON[d]} tone="accent" size={44} />
                <span className={s.text}>
                  <span className={s.doorName}>{say(DOOR_WORD[d][0])}</span>
                  <span className={s.line}>{say(DOOR_WORD[d][1])}</span>
                </span>
                <Icon name="chevronEnd" size={18} />
              </button>
            </Card>))}
        </ul>
        <p className={s.demo} role="note">{say("demo")}</p>
      </div>
    </main>
  );
}
