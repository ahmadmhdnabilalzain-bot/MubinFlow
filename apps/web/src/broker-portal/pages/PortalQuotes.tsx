import { useState, type ReactNode } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { Chip, Empty, Info, PortalPage } from "../parts";
import { portalHref } from "../routes";
import type { PortalOption, PortalQuote } from "../quotes";
import { useWords, type Say } from "../words";
import s from "../portal.module.css";

/** What a client sees of the quotation(s) the handler shared: each
 * option side by side and one "Accept this option" per option. Nothing
 * here is the broker's: no commission, no insurer fees, no staff. */
export interface QuotesProps {
  quotes: readonly PortalQuote[];
  /** The quotation a deeper route names; null shows them all. */
  only: string | null;
  /** Accept: the page shows the answer; null means it was recorded. */
  onAccept: (quoteId: string, optionId: string) => "EXPIRED" | "ERROR"
    | null;
}

/** "10:00" from an ISO date-time; empty when it has no time. */
const timeOf = (at: string): string => at.includes("T")
  ? at.slice(11, 16) : "";

function Row(p: { label: string; children: ReactNode }) {
  return (<div className={s.fact}><dt>{p.label}</dt>
    <dd>{p.children}</dd></div>);
}

function OptionCard(p: { q: PortalQuote; o: PortalOption; say: Say;
  canAccept: boolean; picked: boolean; onPick: () => void }) {
  const { o, say } = p;
  return (
    <Card container pad="md"
      {...(o.recommended ? { variant: "tinted" as const,
        tone: "positive" as const } : {})}>
      <div className={s.item}>
        <div className={s.itemHead}>
          <h3 className={s.title}>{say("quotes.option",
            { letter: o.letter })}</h3>
          {o.recommended && <Chip tone="positive">
            {say("quotes.recommended")}</Chip>}
          {p.picked && <Chip tone="info">{o.letter}</Chip>}
        </div>
        <dl className={s.facts}>
          <Row label={say("quotes.insurer")}>{o.insurerName}</Row>
          <Row label={say("quotes.cover")}>{o.product}</Row>
          <Row label={say("quotes.excess")}>
            <Money value={o.excessFils} /></Row>
          <Row label={say("quotes.addons")}>
            {o.addOns.length === 0 ? say("quotes.addonsNone")
              : o.addOns.map((a) => a.name).join(", ")}</Row>
          <Row label={say("quotes.premium")}>
            <Money value={o.premiumFils} /></Row>
          {o.feeFils > 0n && <Row label={say("quotes.fee")}>
            <Money value={o.feeFils} /></Row>}
          <Row label={say("quotes.vat")}><Money value={o.vatFils} /></Row>
          <Row label={say("quotes.total")}>
            <strong><Money value={o.totalFils} /></strong></Row>
        </dl>
        {o.terms.length > 0 && (
          <details className={s.terms}>
            <summary>{say("quotes.benefits")}</summary>
            <ul>{o.terms.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>)}
        {p.canAccept && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            aria-label={say("quotes.acceptAria", { letter: o.letter,
              insurer: o.insurerName })} onClick={p.onPick}>
            {say("quotes.accept")}</button>)}
      </div>
    </Card>);
}

function QuoteBlock(p: { q: PortalQuote; say: Say; link: boolean;
  onAccept: QuotesProps["onAccept"] }) {
  const { q, say } = p;
  const { lang } = useLocale();
  const [err, setErr] = useState<string | null>(null);
  const open = q.state === "open";
  const pick = (optionId: string): void => {
    const r = p.onAccept(q.id, optionId);
    setErr(r === null ? null : say(r === "EXPIRED" ? "quotes.expired"
      : "quotes.error"));
  };
  return (
    <section className={s.stack} aria-label={`${say(q.line === "motor"
      ? "quotes.line.motor" : "quotes.line.medical")} ${q.id}`}>
      <SectionHeader title={say(q.line === "motor" ? "quotes.line.motor"
        : "quotes.line.medical")} />
      {q.validUntil !== null && <p className={s.sub}>
        {say("quotes.validUntil", { date: formatDate(q.validUntil,
          lang) })}</p>}
      {q.state === "expired" && <Info tone="attention">
        <span>{say("quotes.expired")}</span></Info>}
      {q.state === "accepted" && q.chosen !== null && (<>
        <Info tone="positive">
          <span className={s.title} data-testid="quote-chosen">
            {say("quotes.chosen", { letter: q.chosen.letter,
              date: formatDate(q.chosen.at.slice(0, 10), lang) })}</span>
          <span className={s.sub}>{q.chosen.insurerName}.{" "}
            {say("quotes.chosenAt", { time: timeOf(q.chosen.at),
              channel: say(q.chosen.channel === "portal"
                ? "quotes.channel.portal" : "quotes.channel.other") })}
          </span>
        </Info></>)}
      <ul className={`${s.list} ${s.grid3}`}>
        {q.options.map((o) => (
          <li key={o.id}>
            <OptionCard q={q} o={o} say={say} canAccept={open}
              picked={q.chosen?.letter === o.letter}
              onPick={() => pick(o.id)} />
          </li>))}
      </ul>
      {err !== null && <p role="alert" className={s.sub}>{err}</p>}
      {p.link && <a className={`${b.btn} ${b.secondary}`}
        href={portalHref("quotes", q.id)}>{say("quotes.open")}</a>}
    </section>);
}

export function PortalQuotes(p: QuotesProps) {
  const say = useWords();
  const shown = p.only === null ? p.quotes
    : p.quotes.filter((q) => q.id === p.only);
  const missing = p.only !== null && shown.length === 0;
  return (
    <PortalPage title={say("quotes.title")}
      lede={missing ? undefined : say("quotes.lede")}>
      {missing && <Empty>{say("quotes.notFound")}</Empty>}
      {!missing && shown.length === 0 && <Empty>{say("quotes.none")}</Empty>}
      {shown.map((q) => (
        <QuoteBlock key={q.id} q={q} say={say} link={p.only === null
          && shown.length > 1} onAccept={p.onAccept} />))}
      {p.only !== null && <a className={`${b.btn} ${b.secondary}`}
        href={portalHref("quotes")}>{say("quotes.back")}</a>}
      <p className={s.sub}>{say("quotes.demo")}</p>
    </PortalPage>);
}
