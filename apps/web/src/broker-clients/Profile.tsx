import { ClientProperty } from "../broker-property/Panels";
import { AssignPanel } from "../broker-book/AssignPanel";
import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";
import { claimRef } from "../broker-links/model";
import { ActionLink } from "../broker-links/RecordLink";
import { useLinks } from "../broker-links/useLinks";
import { OPEN_CONVERSATION, pick } from "../broker-links/words";
import { countOf, dayWords, plainTitle, staffName, whenWords }
  from "../broker-links/text";
import { Money } from "../ui/Money";
import { Card, StatusChip } from "../ui/kit";
import { KIND_WORD } from "./detail";
import { MessageList } from "./MessageList";
import {
  inForce, insurerName, invoicesOfScope, profileOf, receiptOf, scopeOf,
  type Profile as P,
} from "./model";
import { useBooks } from "../broker-premiums/hooks";
import { premiumStateOf, type PremiumState } from
  "../broker-premiums/world";
import { brokerBook, STAFF_SLOTS } from "./source";
import { useClientRefusal, useClientsBook } from "./live";
import type { BrokerBook, BrokerClient, Claim, Policy } from "./source";
import { useWords, type Say } from "./words";
import { Missing, Refused } from "./Missing";
import { SCAN_TITLE } from "../broker-docs/sample";
import { leadsOf, storedClaims } from "./motor";
import { useDemo } from "../demo/state";
import { FileDocuments } from "../broker-docread/FileDocuments";
import { CLIENT_KINDS, COMPANY_KINDS } from "../broker-docread/kinds";
import { ClientRenewals } from "../broker-renewals/ClientRenewals";
import { CrossActions } from "../broker-links/CrossActions";
import s from "./clients.module.css";
import {
  Breakable, Face, Facts, Figures, Items, Page, Panel, Why, type Cell,
  type ListItem,
} from "./parts";

interface ClaimRow {
  key: string; no: string; sub: string; status: Claim["status"];
  href: string;
}

const TONE: Record<PremiumState, "attention" | "positive" | "neutral"> =
  { overdue: "attention", paid: "positive", invoiced: "neutral",
    "link-sent": "neutral", "part-paid": "neutral", credited: "neutral",
    refunded: "neutral" };

const OPEN = new Set(["settled", "declined", "closed"]);
const here = (id: string, ...rest: string[]): string =>
  `#/broker/clients/${[id, ...rest].join("/")}`;

/** `#/broker/clients/<id>`: one profile for the whole client. */
export function Profile(p: { id: string }) {
  const say = useWords();
  const { lang } = useLocale();
  const link = useLinks();
  const book = useClientsBook();
  const refused = useClientRefusal(p.id);
  const { state } = useDemo();
  const books = useBooks();
  const pr = profileOf(book, p.id, state.bkPrem,
    state.brokerConsentAdded, state.brokerSent);
  if (refused !== null) return <Refused text={refused} />;
  if (pr === null) return <Missing />;
  const c = pr.client;
  const scope = new Set(scopeOf(book, c).map((x) => x.id));
  const invoices = invoicesOfScope(books, scope);
  const live = pr.policies.filter(inForce);
  const premium = live.reduce((t, x) => t + x.totalFils, 0n);
  const stored = storedClaims(book, scope, state);
  const rows: ClaimRow[] = [
    ...stored.added.map((x) => ({ key: x.id, no: x.claimNo,
      sub: `${x.claimant}, ${dayWords(x.filedOn, lang)}`, status: x.status,
      href: x.href })),
    ...pr.claims.map((x) => ({ key: x.id, no: x.claimNo,
      sub: `${x.claimantName}, ${dayWords(x.filedOn, lang)}`,
      status: stored.moved[x.id] ?? x.status,
      href: link(claimRef(x)) ?? here(c.id, "claim", x.id) }))];
  const openClaims = rows.filter((x) => !OPEN.has(x.status));
  const leads = leadsOf(state, scope);
  const scans = state.brokerFiled.filter((r) => !r.undone &&
    scope.has(r.clientId));
  return (
    <Page title={c.name}
      actions={<a className={s.link} href="#/broker/clients">
        {say("back")}</a>}>
      <Banners pr={pr} say={say} />
      <Figures items={[
        { key: "n", label: say("figure.policies"), value: live.length,
          why: say("figure.why.policies") },
        { key: "p", label: say("figure.premium"),
          value: <Money value={fils(premium)} size="md" />,
          why: say("figure.why.premium") },
        { key: "c", label: say("figure.claims"), value: openClaims.length,
          why: say("figure.why.claims") },
        { key: "d", label: say("figure.pastdue"), value: pr.pastDue === null
          ? say("none") : <Money value={pr.pastDue.total} size="md" />,
        why: say("figure.why.pastdue") },
      ]} />
      <div className={s.cols}>
        <Contact c={c} say={say} lang={lang} />
        <Tree pr={pr} say={say} />
      </div>
      <Panel title={say("sec.policies")} count={pr.policies.length}>
        {pr.policies.length === 0 ? <p className={s.muted}>
          {say("no.policies")}</p> : <Items label={say("sec.policies")}
          items={pr.policies.map((x) => policyItem(book, c.id, x, say,
            lang))} />}
      </Panel>
      <ClientProperty clientId={c.id} />
      <ClientRenewals scope={scope} />
      <AssignPanel clientId={c.id} />
      {invoices.length === 0 ? null : (
        <Panel title={say("sec.invoices")} count={invoices.length}>
          <Items label={say("sec.invoices")} items={invoices.map((v) => {
            const i = v.inv;
            const st = premiumStateOf(books, v, state.bkPrem);
            const no = receiptOf(book, i.invoiceNo);
            return { key: i.id, title: i.invoiceNo,
              href: link({ kind: "invoice", id: i.id }) ?? here(c.id),
              sub: say("invoice.due", { date: dayWords(i.dueOn, lang) }),
              end: <span><Money value={i.totalFils} size="sm" />{" "}
                <StatusChip tone={TONE[st]}>{say(`st.${st}`)}</StatusChip>
                {no !== null && st === "paid" && (
                  <> <span className={s.muted}>{say("invoice.receipt",
                    { no })}</span></>)}
              </span> };
          })} />
        </Panel>)}
      <div className={s.cols}>
        <Panel title={say("sec.claims")} count={rows.length}>
          {rows.length === 0 ? <p className={s.muted}>
            {say("no.claims")}</p> : <Items label={say("sec.claims")}
            items={rows.map((x) => ({ key: x.key, href: x.href,
              title: x.no, sub: x.sub,
              end: <StatusChip tone={OPEN.has(x.status) ? "neutral"
                : "attention"}>{say(`st.${x.status}`)}</StatusChip> }))}
          />}
        </Panel>
        <Panel title={say("sec.vehicles")} count={pr.vehicles.length}>
          {pr.vehicles.length === 0 ? <p className={s.muted}>
            {say("no.vehicles")}</p> : <Items label={say("sec.vehicles")}
            items={pr.vehicles.map((v) => ({ key: v.id,
              href: here(c.id, "vehicle", v.id),
              title: `${v.make} ${v.model} ${v.year}`,
              sub: say("vehicle.reg", { plate: v.plate,
                date: dayWords(v.registrationExpiry, lang) }) }))}
          />}
        </Panel>
      </div>
      {leads.length === 0 ? null : (
        <Panel title={say("sec.leads")} count={leads.length}>
          <Items label={say("sec.leads")} items={leads.map((l) => ({
            key: l.id, href: `#/broker-motorclaims/claims/${l.sourceClaimId}`,
            title: say("lead.title", { vehicle: l.vehicle }),
            sub: say("lead.sub", { date: l.createdOn }),
            end: <StatusChip tone="attention">
              {say("lead.priority")}</StatusChip> }))} />
        </Panel>)}
      <Panel title={say("sec.quotes")} count={pr.quotes.length}>
        {pr.quotes.length === 0 ? <p className={s.muted}>
          {say("no.quotes")}</p> : <Items label={say("sec.quotes")}
          items={pr.quotes.map((q) => ({ key: q.id,
            href: link({ kind: "quotation", id: q.id })
              ?? here(c.id, "quote", q.id),
            title: `${q.id}, version ${q.version}`,
            sub: say("quote.valid", { date: dayWords(q.validUntil, lang) }),
            end: <StatusChip tone="info">{say(`st.${q.status}`)}</StatusChip>
              }))} />}
      </Panel>
      <div className={s.cols}>
        <Panel title={say("sec.messages")} count={pr.messageCount}
          sub={say("msg.demo")}>
          {pr.messages.length === 0 ? <p className={s.muted}>
            {say("no.messages")}</p> : <>
            <MessageList messages={pr.messages} />
            <div className={s.linkRow}>
              <a className={s.link} href={here(c.id, "messages")}>
                {say("all.messages", { n: pr.messageCount })}</a>
              <ActionLink to={{ kind: "thread", id: c.id }}
                label={pick(OPEN_CONVERSATION, lang)} />
            </div></>}
        </Panel>
        <Panel title={say("sec.consent")} informational>
          <ul className={s.list} aria-label={say("sec.consent")}>
            {pr.consents.map((x) => (
              <li key={x.purpose} className={s.item}>
                <span className={s.itemMain}>
                  {say(`consent.${x.purpose}`)}
                  {x.record === null ? null : <small>
                    {say("consent.on", { when: whenWords(x.record.at, lang),
                      channel: say(`via.${x.record.channel}`) })}
                  </small>}</span>
                <StatusChip tone={x.record === null ? "neutral"
                  : x.record.granted ? "positive" : "attention"}>
                  {x.record === null ? say("consent.none")
                    : x.record.granted ? say("consent.given")
                      : say("consent.withdrawn")}</StatusChip>
              </li>))}
          </ul>
        </Panel>
      </div>
      <Panel title={say("sec.docs")}
        count={pr.documents.length + scans.length}>
        {pr.documents.length + scans.length === 0 ? <p
          className={s.muted}>{say("no.docs")}</p> : <Items
          label={say("sec.docs")}
          items={[...pr.documents.map((d) => ({ key: d.id,
            href: here(c.id, "document", d.id),
            title: plainTitle(d.title),
            sub: say("doc.uploaded", { date: dayWords(d.uploadedOn, lang) }),
            end: d.expiresOn === undefined ? ""
              : say("doc.expires", { date: dayWords(d.expiresOn, lang) }) })),
          ...scans.map((r) => ({ key: `scan-${String(r.id)}`,
            href: "#/broker-docs/scan", title: SCAN_TITLE[r.kind],
            sub: say("doc.filed", { date: dayWords(r.on, lang),
              fields: countOf(r.fields.length,
              "field", "fields") }), end: "" }))]} />}
        <FileDocuments clientId={c.id} purpose={c.kind === "company"
          ? "company" : "other"} kinds={c.kind === "company"
          ? COMPANY_KINDS : CLIENT_KINDS} />
      </Panel>
    </Page>
  );
}

function policyItem(book: BrokerBook, clientId: string, x: Policy,
  say: Say, lang: Lang): ListItem {
  return { key: x.id, href: here(clientId, "policy", x.id),
    title: `${x.policyNo}, ${KIND_WORD[x.kind]}`,
    sub: `${insurerName(book, x.insurerId)}, ${say("ends",
      { date: dayWords(x.end, lang) })}`,
    end: <StatusChip tone={inForce(x) ? "positive"
      : x.status === "renewed" ? "info" : "attention"}>{say(`st.${x.status}`)}
    </StatusChip> };
}

function Banners(p: { pr: P; say: Say }) {
  const { pr, say } = p;
  const out: ReactNode[] = [];
  if (pr.pastDue !== null) {
    out.push(
      <Card key="pd" variant="tinted" tone="critical" pad="md" informational>
        <strong>{say("pastdue.title")}</strong>
        <p className={s.muted}>{say(pr.pastDue.lines.length === 1
          ? "pastdue.one" : "pastdue.many",
        { n: pr.pastDue.lines.length })}</p>
        <Money value={pr.pastDue.total} size="md" />
        <Why label={say("figure.why")} text={say("pastdue.why")} />
      </Card>);
  }
  for (const x of pr.crossSell) {
    out.push(
      <Card key={x.missing} variant="tinted" tone="info" pad="md"
        informational>
        <strong>{say("cross.title")}</strong>
        <p className={s.muted}>{say(x.missing === "medical"
          ? "cross.medical" : "cross.motor")}</p>
        <CrossActions client={pr.client} line={x.missing} />
      </Card>);
  }
  return out.length === 0 ? null : <>{out}</>;
}

function Contact(p: { c: BrokerClient; say: Say; lang: Lang }) {
  const { c, say, lang } = p;
  const rows: [string, Cell][] = [
    [say("phone"), c.phone],
    [say("email"), { node: <Breakable text={c.email} /> }],
    [say("emirate"), c.emirate],
    [say("channel"), say(`pref.${c.preferredChannel}`)],
    [say("since"), dayWords(c.clientSince, lang)],
    [say("producer.is"), staffName(c.producer)],
    [say("handler.is"), staffName(c.handler)],
  ];
  if (c.emiratesIdMasked !== undefined) {
    rows.push([say("eid"), c.emiratesIdMasked]);
  }
  if (c.visaExpiry !== undefined) {
    rows.push([say("visa"), dayWords(c.visaExpiry, lang)]);
  }
  return (
    <Panel title={say("sec.contact")} informational>
      <div style={{ display: "flex", gap: "var(--space-3)",
        alignItems: "center" }}><Face id={c.id} name={c.name} />
        <span>{c.kind === "company" ? say("kind.company")
          : say("kind.person")}</span></div>
      <Facts rows={rows} />
    </Panel>
  );
}

function Tree(p: { pr: P; say: Say }) {
  const { pr, say } = p;
  const link = (c: BrokerClient): ListItem => ({ key: c.id,
    href: here(c.id), title: c.name, sub: c.relation ?? c.kind });
  if (pr.household !== null) {
    const h = pr.household;
    const people: ListItem[] = [
      ...(h.head === null ? [] : [{ ...link(h.head), sub: say("head") }]),
      ...(h.spouse === null ? [] : [{ ...link(h.spouse),
        sub: say("spouse") }]),
      ...h.children.map((x) => ({ ...link(x), sub: say("children") })),
    ];
    const bene = h.beneficiaries.map((x) => ({ ...link(x),
      key: `b-${x.id}`, sub: say("beneficiaries") }));
    return (
      <Panel title={say("sec.household")} sub={h.household.name}>
        <Items label={say("sec.household")} items={[...people, ...bene]} />
      </Panel>
    );
  }
  if (pr.company !== null) {
    const co = pr.company;
    const rows: [string, Cell][] = [];
    if (co.contact !== null && co.contact !== undefined) {
      rows.push([say("contact.person"), `${co.contact.name}, ` +
        `${co.contact.role}`], [say("phone"), co.contact.phone],
      [say("email"), { node: <Breakable text={co.contact.email} /> }]);
    }
    rows.push([say("employees"), String(co.covered.length)]);
    for (const f of co.fleets) {
      rows.push([say("fleet"), `${f.fleet.name}, ` +
        `${f.vehicles.length}`]);
    }
    return (
      <Panel title={say("sec.company")} informational>
        <Facts rows={rows} />
      </Panel>
    );
  }
  return null;
}
