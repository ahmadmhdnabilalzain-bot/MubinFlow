import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { Chip, Day, Empty, PortalPage } from "../parts";
import { QuickActions } from "./QuickActions";
import type { PortalQuote } from "../quotes";
import { portalHref } from "../routes";
import {
  isLive, openClaims, openInvoices, renewalsDue, type ClientScope,
} from "../scope";
import { CLAIM_STATUS, KIND_WORD, useWords, whenWords } from "../words";
import cs from "../../broker-client/client.module.css";
import s from "../portal.module.css";

/**
 * Home: my policies at a glance, what is due, a renewal coming up and
 * any open claim. Nothing here is the broker's: no commission, no fees
 * from insurers, no staff.
 */
export function PortalHome(p: { scope: ClientScope;
  quotes?: readonly PortalQuote[] }) {
  const sc = p.scope;
  const { lang } = useLocale();
  const quotes = p.quotes ?? [];
  const say = useWords();
  const live = sc.policies.filter(isLive);
  const due = openInvoices(sc);
  const renew = renewalsDue(sc);
  const claims = openClaims(sc);
  return (
    <PortalPage title={say("home.welcome", { name: sc.headName })}
      lede={say("home.lede")}>
      <dl className={cs["figures"]}>
        <div className={cs["figure"]}><dt>{say("home.inForce")}</dt>
          <dd>{live.length}</dd></div>
        <div className={cs["figure"]}><dt>{say("home.dueCount")}</dt>
          <dd>{due.length}</dd></div>
        <div className={cs["figure"]}><dt>{say("home.openClaims")}</dt>
          <dd>{claims.length}</dd></div>
      </dl>
      <QuickActions />
      <section aria-labelledby="pt-attn" className={s.stack}>
        <SectionHeader id="pt-attn" title={say("home.attention")}
          count={quotes.length + due.length + renew.length
            + claims.length} />
        {quotes.length + due.length + renew.length + claims.length === 0
          && <Empty>{say("home.nothing")}</Empty>}
        <ul className={s.list}>
          {quotes.map((x) => (
            <li key={x.id}>
              <Card href={portalHref("quotes", x.id)} pad="md">
                <div className={s.item}>
                  <span className={s.title}>{x.state === "open"
                    ? say("quotes.homeOpen", { n: x.options.length,
                      date: formatDate(x.validUntil ?? "", lang) })
                    : x.state === "accepted" && x.chosen !== null
                      ? say("quotes.homeChosen", { letter: x.chosen.letter })
                      : say("quotes.homeExpired")}</span>
                  {x.state === "accepted" && x.chosen !== null && (
                    <span className={s.sub}>{say("quotes.chosen", {
                      letter: x.chosen.letter, date: formatDate(
                        x.chosen.at.slice(0, 10), lang) })}</span>)}
                </div>
              </Card>
            </li>
          ))}
          {due.map((i) => (
            <li key={i.id}>
              <Card href={portalHref("payments")} pad="md">
                <div className={s.item}>
                  <div className={s.itemHead}>
                    <span className={s.title}>{say("home.paymentDue")}</span>
                    {i.pastDue ? <Chip tone="critical">
                      {say("home.pastDue")}</Chip>
                      : <Chip tone="attention">
                        {say("home.dueWhen", {
                          when: whenWords(i.daysToDue, say) })}</Chip>}
                  </div>
                  <Money value={i.dueFils} size="lg" />
                  <span className={s.sub}>{i.invoiceNo}{say("home.dueOn")}{" "}
                    <Day iso={i.dueOn} /></span>
                </div>
              </Card>
            </li>
          ))}
          {renew.map((x) => (
            <li key={x.id}>
              <Card href={portalHref("cover", x.id)} pad="md">
                <div className={s.item}>
                  <div className={s.itemHead}>
                    <span className={s.title}>{say("home.renewal")}</span>
                    <Chip tone="attention">
                      {say("home.endsWhen", {
                        when: whenWords(x.daysToEnd, say) })}</Chip>
                  </div>
                  <span>{KIND_WORD[x.kind]}, {x.policyNo}</span>
                  <span className={s.sub}>{say("home.ends")}{" "}
                    <Day iso={x.end} />. {say("home.handler")}</span>
                </div>
              </Card>
            </li>
          ))}
          {claims.map((c) => {
            const st = CLAIM_STATUS[c.status];
            return (
              <li key={c.id}>
                <Card href={portalHref("claims", c.id)} pad="md">
                  <div className={s.item}>
                    <div className={s.itemHead}>
                      <span className={s.title}>{say("home.openClaim")}</span>
                      <Chip tone={st.tone}>{st.word}</Chip>
                    </div>
                    <span>{c.claimNo}, {c.claimantName}</span>
                    <span className={s.sub}>{st.tell}</span>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="pt-pol" className={s.stack}>
        <SectionHeader id="pt-pol" title={say("home.policies")}
          count={live.length} />
        {live.length === 0 && <Empty>{say("home.noPolicies")}</Empty>}
        <ul className={`${s.list} ${s.grid}`}>
          {live.map((x) => (
            <li key={x.id}>
              <Card href={portalHref("cover", x.id)} pad="md">
                <div className={s.item}>
                  <span className={s.title}>{KIND_WORD[x.kind]}</span>
                  <span>{x.insurerName}</span>
                  <span className={s.sub}>{x.policyNo}. {say("home.until")}{" "}
                    <Day iso={x.end} /></span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </PortalPage>
  );
}
