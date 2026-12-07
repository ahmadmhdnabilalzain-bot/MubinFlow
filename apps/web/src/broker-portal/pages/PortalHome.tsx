import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import { Chip, Day, Empty, PortalPage } from "../parts";
import { portalHref } from "../routes";
import {
  isLive, openClaims, openInvoices, renewalsDue, type ClientScope,
} from "../scope";
import { CLAIM_STATUS, KIND_WORD, whenWords } from "../words";
import cs from "../../broker-client/client.module.css";
import s from "../portal.module.css";

/**
 * Home: my policies at a glance, what is due, a renewal coming up and
 * any open claim. Nothing here is the broker's: no commission, no fees
 * from insurers, no staff.
 */
export function PortalHome(p: { scope: ClientScope }) {
  const sc = p.scope;
  const live = sc.policies.filter(isLive);
  const due = openInvoices(sc);
  const renew = renewalsDue(sc);
  const claims = openClaims(sc);
  return (
    <PortalPage title={`Welcome, ${sc.headName}`}
      lede="Your cover, payments and claims in one place.">
      <dl className={cs["figures"]}>
        <div className={cs["figure"]}><dt>Policies in force</dt>
          <dd>{live.length}</dd></div>
        <div className={cs["figure"]}><dt>Payments due</dt>
          <dd>{due.length}</dd></div>
        <div className={cs["figure"]}><dt>Open claims</dt>
          <dd>{claims.length}</dd></div>
      </dl>
      <section aria-labelledby="pt-attn" className={s.stack}>
        <SectionHeader id="pt-attn" title="Needs your attention"
          count={due.length + renew.length + claims.length} />
        {due.length + renew.length + claims.length === 0
          && <Empty>Nothing needs you today.</Empty>}
        <ul className={s.list}>
          {due.map((i) => (
            <li key={i.id}>
              <Card href={portalHref("payments")} pad="md">
                <div className={s.item}>
                  <div className={s.itemHead}>
                    <span className={s.title}>Payment due</span>
                    {i.pastDue ? <Chip tone="critical">Past due</Chip>
                      : <Chip tone="attention">
                        Due {whenWords(i.daysToDue)}</Chip>}
                  </div>
                  <Money value={i.dueFils} size="lg" />
                  <span className={s.sub}>{i.invoiceNo}, due{" "}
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
                    <span className={s.title}>Renewal due</span>
                    <Chip tone="attention">
                      Ends {whenWords(x.daysToEnd)}</Chip>
                  </div>
                  <span>{KIND_WORD[x.kind]}, {x.policyNo}</span>
                  <span className={s.sub}>Ends <Day iso={x.end} />.
                    Your account handler will be in touch.</span>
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
                      <span className={s.title}>Open claim</span>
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
        <SectionHeader id="pt-pol" title="My policies"
          count={live.length}
          action={<a className={s.link} href={portalHref("cover")}>
            My cover</a>} />
        {live.length === 0 && <Empty>No active policies.</Empty>}
        <ul className={`${s.list} ${s.grid}`}>
          {live.map((x) => (
            <li key={x.id}>
              <Card href={portalHref("cover", x.id)} pad="md">
                <div className={s.item}>
                  <span className={s.title}>{KIND_WORD[x.kind]}</span>
                  <span>{x.insurerName}</span>
                  <span className={s.sub}>{x.policyNo}. Until{" "}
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
