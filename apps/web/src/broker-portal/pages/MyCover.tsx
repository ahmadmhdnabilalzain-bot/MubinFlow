import { useEffect, useState, type ReactNode } from "react";
import type { Fils } from "@payroll/engine";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import type { BrokerBook } from "../source";
import { Money } from "../../ui/Money";
import {
  addOnsOf, benefitRows, cardsOf, termsText, TERMS_DEMO_LINE, TERMS_SAMPLE_NOTE,
  type TermsLine,
} from "../cover";
import { Chip, Day, Empty, Facts, Pick, PortalPage } from "../parts";
import type { ClientScope } from "../scope";
import { HowToClaim } from "./HowToClaim";
import {
  KIND_WORD, POLICY_STATUS, useWords, type Say,
} from "../words";
import s from "../portal.module.css";

/**
 * My cover: one policy at a time with its benefits and limits, excess,
 * add-ons, the plain terms (a SAMPLE summary) and a digital insurance
 * card for each insured person or vehicle (SAMPLE). `network` draws
 * that policy's network at the foot (hospitals for a medical policy,
 * garages for a motor one); `toNetwork` scrolls it into view.
 */
export function MyCover(p: { scope: ClientScope; book: BrokerBook;
  policyId?: string | undefined;
  network?: ((policyId: string) => ReactNode) | undefined;
  toNetwork?: boolean | undefined }) {
  const { scope: sc, book } = p;
  const say = useWords();
  const list = sc.policies.filter((x) => x.status !== "renewed");
  const first = list.find((x) => x.id === p.policyId) ?? list[0];
  const [id, setId] = useState(first?.id ?? "");
  const pol = list.find((x) => x.id === id) ?? first;
  const shown = pol?.id;
  useEffect(() => {
    if (p.toNetwork !== true || shown === undefined) return undefined;
    // After the page change has put the page at its top (routeMotion).
    const frame = requestAnimationFrame(() => {
      document.getElementById("pt-net")?.scrollIntoView?.({
        block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [p.toNetwork, shown]);
  if (!pol) {
    return <PortalPage title={say("cover.title")}><Empty>
      {say("cover.none")}</Empty></PortalPage>;
  }
  const st = POLICY_STATUS[pol.status] ?? POLICY_STATUS["live"]!;
  const addOns = addOnsOf(book, pol);
  // A policy still with the insurer has no number and no cards yet.
  const waiting = pol.status === "placing";
  const labelOf = (x: typeof pol): string => x.status === "placing"
    ? `${KIND_WORD[x.kind]}, ${say("cover.waitingTag")}`
    : `${KIND_WORD[x.kind]} ${x.policyNo.slice(-4)}`;
  return (
    <PortalPage title={say("cover.title")}
      lede={say("cover.lede")}>
      <Pick label={say("cover.policy")} value={pol.id}
        options={list.map((x) => ({ value: x.id,
          label: labelOf(x) }))}
        onChange={setId} />
      <Card informational pad="md">
        <div className={s.item}>
          <div className={s.itemHead}>
            <span className={s.title}>{pol.planName}</span>
            <Chip tone={st.tone}>{st.word}</Chip>
          </div>
          <span>{pol.insurerName}</span>
          {waiting ? <span className={s.sub}>{say("cover.waiting")}</span>
            : <span className={s.sub}>{pol.policyNo}. <Day iso={pol.start} />
              {say("cover.to")}<Day iso={pol.end} /></span>}
          <span className={s.sub}>{say("cover.cost")}{" "}
            <Money value={pol.totalFils} /></span>
        </div>
      </Card>
      <section aria-labelledby="pt-ben" className={s.stack}>
        <SectionHeader id="pt-ben" title={say("cover.benefits")} />
        <Card informational pad="md">
          <Facts rows={benefitRows(book, pol)} />
        </Card>
      </section>
      {addOns.length > 0 && (
        <section aria-labelledby="pt-add" className={s.stack}>
          <SectionHeader id="pt-add" title={say("cover.addons")} />
          <Card informational pad="md">
            <dl className={s.facts}>
              {addOns.map((a) => (
                <div key={a.kind} className={s.fact}>
                  <dt>{a.label}</dt>
                  <dd>{a.state === "included" ? say("cover.included")
                    : a.state === "optional"
                      ? <Optional say={say} fils={a.priceFils} />
                      : say("cover.notoffered")}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>
      )}
      {pol.line === "medical" && <HowToClaim />}
      {pol.line !== "home" && (
      <section aria-labelledby="pt-card" className={s.stack}>
        <SectionHeader id="pt-card" title={say("cover.cards")}
          sub={waiting ? undefined : say("cover.cards.sub")} />
        {waiting && <Empty>{say("cover.waitingCards")}</Empty>}
        <ul className={`${s.list} ${s.grid}`}>
          {(waiting ? [] : cardsOf(pol)).map((c) => (
            <li key={c.key}>
              <div className={s.card} data-testid="insurance-card">
                <span className={s.sub}>{c.insurerName}</span>
                <span className={s.cardName}>{c.holder}</span>
                <span>{c.detail}</span>
                <span className={s.sub}>{c.policyNo}. {say("cover.valid")}{" "}
                  <Day iso={c.validUntil} /></span>
              </div>
            </li>
          ))}
        </ul>
        {!waiting && cardsOf(pol).length === 0 && (
          <Empty>{say("cover.nocards")}</Empty>)}
      </section>)}
      <section aria-labelledby="pt-terms" className={s.stack}>
        <SectionHeader id="pt-terms" title={say("cover.terms")} />
        <Card container pad="md">
          <p className={s.note}>{TERMS_DEMO_LINE}</p>
          <p className={s.note}>{TERMS_SAMPLE_NOTE}</p>
          {termsText(book, pol).map((b) => (
            <section key={b.heading} className={s.terms}>
              <h3 className={s.termsHead}>{b.heading}</h3>
              <ul>{b.lines.map((x) => (
                <li key={x.text}><TermLine line={x} /></li>))}</ul>
            </section>
          ))}
        </Card>
      </section>
      {pol.line !== "home" && p.network?.(pol.id)}
    </PortalPage>
  );
}

/** "Optional, AED 120 a year": the price sits where the words put it. */
function Optional(p: { say: Say; fils: Fils }) {
  const [pre = "", post = ""] = p.say("cover.optional",
    { price: "\u0000" }).split("\u0000");
  return <>{pre}<Money value={p.fils} />{post}</>;
}

/** A terms line; its amount, where it has one, goes through Money. */
function TermLine(p: { line: TermsLine }) {
  const [pre = "", post = ""] = p.line.text.split("{money}");
  return p.line.money === undefined ? <>{p.line.text}</>
    : <>{pre}<Money value={p.line.money} />{post}</>;
}
