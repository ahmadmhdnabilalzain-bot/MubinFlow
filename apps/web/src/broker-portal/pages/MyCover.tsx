import { useState } from "react";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import type { BrokerBook } from "@payroll/demo-data/broker/types";
import { Money } from "../../ui/Money";
import {
  addOnsOf, benefitRows, cardsOf, termsOf, TERMS_SAMPLE_NOTE,
} from "../cover";
import { Chip, Day, Empty, Facts, Pick, PortalPage } from "../parts";
import type { ClientScope } from "../scope";
import { KIND_WORD, POLICY_STATUS } from "../words";
import s from "../portal.module.css";

/**
 * My cover: one policy at a time with its benefits and limits, excess,
 * add-ons, the plain terms (a SAMPLE summary) and a digital insurance
 * card for each insured person or vehicle (SAMPLE).
 */
export function MyCover(p: { scope: ClientScope; book: BrokerBook;
  policyId?: string | undefined }) {
  const { scope: sc, book } = p;
  const list = sc.policies.filter((x) => x.status !== "renewed");
  const first = list.find((x) => x.id === p.policyId) ?? list[0];
  const [id, setId] = useState(first?.id ?? "");
  const pol = list.find((x) => x.id === id) ?? first;
  if (!pol) {
    return <PortalPage title="My cover"><Empty>
      No policies yet.</Empty></PortalPage>;
  }
  const st = POLICY_STATUS[pol.status] ?? POLICY_STATUS["live"]!;
  const addOns = addOnsOf(book, pol);
  return (
    <PortalPage title="My cover"
      lede="What each policy covers, in plain words.">
      <Pick label="Policy" value={pol.id}
        options={list.map((x) => ({ value: x.id,
          label: `${KIND_WORD[x.kind]} ${x.policyNo.slice(-4)}` }))}
        onChange={setId} />
      <Card informational pad="md">
        <div className={s.item}>
          <div className={s.itemHead}>
            <span className={s.title}>{pol.planName}</span>
            <Chip tone={st.tone}>{st.word}</Chip>
          </div>
          <span>{pol.insurerName}</span>
          <span className={s.sub}>{pol.policyNo}. <Day iso={pol.start} />
            {" to "}<Day iso={pol.end} /></span>
          <span className={s.sub}>Yearly cost with VAT:{" "}
            <Money value={pol.totalFils} /></span>
        </div>
      </Card>
      <section aria-labelledby="pt-ben" className={s.stack}>
        <SectionHeader id="pt-ben" title="Benefits and limits" />
        <Card informational pad="md">
          <Facts rows={benefitRows(book, pol)} />
        </Card>
      </section>
      {addOns.length > 0 && (
        <section aria-labelledby="pt-add" className={s.stack}>
          <SectionHeader id="pt-add" title="Add-ons" />
          <Card informational pad="md">
            <dl className={s.facts}>
              {addOns.map((a) => (
                <div key={a.kind} className={s.fact}>
                  <dt>{a.label}</dt>
                  <dd>{a.state === "included" ? "Included"
                    : a.state === "optional"
                      ? <>Optional, <Money value={a.priceFils} /> a year</>
                      : "Not offered"}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>
      )}
      <section aria-labelledby="pt-card" className={s.stack}>
        <SectionHeader id="pt-card" title="Digital insurance cards"
          sub="Show this on your phone." />
        <ul className={`${s.list} ${s.grid}`}>
          {cardsOf(pol).map((c) => (
            <li key={c.key}>
              <div className={s.card} data-testid="insurance-card">
                <span className={s.sub}>{c.insurerName}</span>
                <span className={s.cardName}>{c.holder}</span>
                <span>{c.detail}</span>
                <span className={s.sub}>{c.policyNo}. Valid until{" "}
                  <Day iso={c.validUntil} /></span>
              </div>
            </li>
          ))}
        </ul>
        {cardsOf(pol).length === 0 && <Empty>No cards for this
          policy.</Empty>}
      </section>
      <section aria-labelledby="pt-terms" className={s.stack}>
        <SectionHeader id="pt-terms" title="Terms and conditions" />
        <Card container pad="md">
          <p className={s.note}>{TERMS_SAMPLE_NOTE}</p>
          {termsOf(pol).map((b) => (
            <details key={b.heading} className={s.terms}>
              <summary>{b.heading}</summary>
              <ul>{b.points.map((x) => <li key={x}>{x}</li>)}</ul>
            </details>
          ))}
        </Card>
      </section>
    </PortalPage>
  );
}
