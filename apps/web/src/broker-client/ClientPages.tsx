import type { ReactElement } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import type { ClientPageId } from "./access";
import { PORTAL_PAGES } from "../broker-portal/mount";
import { COMPANY_PAGES } from "../broker-company/mount";
import { OWING, type ClientView } from "./scope";
import { IN_FORCE } from "./source";
import { useClientView } from "./useClientView";
import { useSay } from "./words";
import s from "./client.module.css";

/**
 * The client app's seven pages (W15a ships each with the client's own
 * records read through broker-client/scope.ts; W15b builds them out).
 * Every page reads `ClientView`: there is no other door to the book.
 */
const KIND: Record<string, string> = {
  motor_comprehensive: "Motor, comprehensive",
  motor_third_party: "Motor, third party",
  medical_individual: "Medical, individual",
  medical_family: "Medical, family",
  medical_group: "Medical, group",
  home: "Home insurance",
};

const Demo = () => <p className={s["demo"]}>{useSay()("demo.line")}</p>;

function Head(p: { title: string }) {
  return <h1 className={s["title"]}>{p.title}</h1>;
}

const dueOf = (v: ClientView) => v.invoices.filter((i) =>
  OWING.includes(i.status));

/** A state name as a plain phrase: "sent-to-insurer" reads "sent to
 * insurer" (the client never sees an internal code). */
const phrase = (state: string): string => state.replace(/-/g, " ");

function Home(p: { v: ClientView }) {
  const say = useSay();
  const { v } = p;
  const me = v.people.find((x) => x.id === v.scope.clientId);
  const live = v.policies.filter((x) => IN_FORCE.includes(x.status));
  const due = dueOf(v);
  const open = v.claims.filter((c) => !["closed", "paid", "declined",
    "settled"].includes(c.status));
  return (<>
    <Head title={say("home.title", { name: me?.name ?? "" })} />
    <dl className={s["figures"]}>
      <div className={s["figure"]}><dt>{say("fig.policies")}</dt>
        <dd>{live.length}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.due")}</dt>
        <dd>{due.length}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.claims")}</dt>
        <dd>{open.length}</dd></div>
    </dl>
    <Demo />
  </>);
}

function Cover(p: { v: ClientView }) {
  const { lang } = useLocale();
  const say = useSay();
  return (<>
    <Head title={say("cover.title")} />
    <ul className={s["list"]}>
      {p.v.policies.map((x) => (
        <li key={x.id} className={s["item"]}>
          {KIND[x.kind] ?? x.kind}, {x.planName}
          <small>{x.policyNo} · {phrase(x.status)} · {formatDate(x.start, lang)}
            {" to "}{formatDate(x.end, lang)}</small>
        </li>))}
    </ul>
    <Demo />
  </>);
}

function Claims(p: { v: ClientView }) {
  const say = useSay();
  return (<>
    <Head title={say("claims.title")} />
    <ul className={s["list"]}>
      {p.v.claims.map((c) => (
        <li key={c.id} className={s["item"]}>{c.claimNo}
          <small>{phrase(c.status)} · {c.summary}</small>
        </li>))}
    </ul>
    <Demo />
  </>);
}

function Payments(p: { v: ClientView }) {
  const { lang } = useLocale();
  const say = useSay();
  return (<>
    <Head title={say("payments.title")} />
    <ul className={s["list"]}>
      {p.v.invoices.map((i) => (
        <li key={i.id} className={s["item"]}>{i.invoiceNo}
          {" "}<Money value={i.totalFils} size="sm" />
          <small>{phrase(i.status)} ·{" "}
            {say("row.due", { date: formatDate(i.dueOn, lang) })}</small>
        </li>))}
    </ul>
    <Demo />
  </>);
}

function Documents(p: { v: ClientView }) {
  const say = useSay();
  return (<>
    <Head title={say("documents.title")} />
    <ul className={s["list"]}>
      {p.v.documents.map((d) => (
        <li key={d.id} className={s["item"]}>{d.title}
          <small>{d.fileName} · {say("row.sample")}</small>
        </li>))}
    </ul>
    <Demo />
  </>);
}

function Messages(p: { v: ClientView }) {
  const { lang } = useLocale();
  const say = useSay();
  return (<>
    <Head title={say("messages.title")} />
    <ul className={s["list"]}>
      {p.v.messages.map((m) => (
        <li key={m.id} className={s["item"]}>{m.subject ?? m.body}
          <small>{m.channel} · {say(m.direction === "in" ? "row.fromYou"
            : "row.fromHandler")} · {formatDate(m.at.slice(0, 10),
            lang)}</small>
        </li>))}
    </ul>
    <Demo />
  </>);
}

/** The words for a household role ("head" is the main member). */
const RELATION_KEY = { head: "rel.head", spouse: "rel.spouse",
  child: "rel.child", parent: "rel.parent" } as const;
function relationWord(say: ReturnType<typeof useSay>,
  r: string | undefined): string | undefined {
  return r !== undefined && r in RELATION_KEY
    ? say(RELATION_KEY[r as keyof typeof RELATION_KEY]) : r;
}

function Profile(p: { v: ClientView }) {
  const say = useSay();
  return (<>
    <Head title={say("profile.title")} />
    <ul className={s["list"]}>
      {p.v.people.map((x) => (
        <li key={x.id} className={s["item"]}>{x.name}
          <small>{[relationWord(say, x.relation), x.emirate, x.phone]
            .filter((w) => w !== undefined && w !== "").join(" · ")}</small>
        </li>))}
    </ul>
    <Demo />
  </>);
}

/** The page of each client button; W15b's pages (broker-portal/
 * mount.tsx) replace them. */
export const CLIENT_PAGES: Record<ClientPageId,
  (p: { v: ClientView }) => ReactElement> = {
  home: Home, quotes: Home, members: Home, fleet: Home, request: Home,
  getquote: Home,
  property: Home,
  cover: Cover,
  claims: Claims,
  payments: Payments, documents: Documents, messages: Messages,
  profile: Profile,
  ...PORTAL_PAGES,
};

/** The page a client path names (its first segment), or null. */
export function ClientPage(p: { id: ClientPageId }) {
  const v = useClientView();
  if (v === null) return null;
  // A company contact's own pages (broker-company); the rest are the
  // shared client pages, read through the company's view.
  const Page = (v.scope.isCompany ? COMPANY_PAGES[p.id] : undefined) ??
    CLIENT_PAGES[p.id];
  return <Page v={v} />;
}
