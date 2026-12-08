import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import { SectionHeader } from "../ui/kit/SectionHeader";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { hrefOf } from "../demo/route";
import { brokerBook } from "../broker-client/viewer";
import { useDemo } from "../demo/state";
import { allPolicies } from "./state";
import { renewalOf } from "./view";
import { say, W } from "./words";
import s from "./property.module.css";

/** Company property of one client, for Client 360. Nothing when the
 * client has none. */
export function ClientProperty(p: { clientId: string }) {
  const { lang } = useLocale();
  const { state } = useDemo();
  const rows = allPolicies(state.bkProperty).filter((x) =>
    x.clientId === p.clientId);
  if (rows.length === 0) return null;
  return (
    <Card as="section" pad="md" labelledBy="c360-prop">
      <SectionHeader level={3} id="c360-prop" title={W.policies}
        count={rows.length} />
      <ul className={s["list"]} data-testid="client-property">
        {rows.map((o) => (
          <li key={o.id} className={s["cardHead"]}>
            <a className={s["link"]} href={hrefOf("broker-property", "p",
              o.id)}>{o.policyNo}: {o.insurerName}</a>
            <span className={s["sub"]}>{formatDate(o.start, lang)} to{" "}
              {formatDate(o.end, lang)}{" "}
              <Money value={o.totalFils} size="sm" /></span>
          </li>))}
      </ul>
    </Card>);
}

/** Company property policies ending within 45 days, in the renewals
 * windows, for the Renewals page. Own-book rule: the seat's clients. */
export function PropertyRenewals(p: { inBook: (clientId: string)
  => boolean }) {
  const { lang } = useLocale();
  const { state } = useDemo();
  const today = brokerBook().today;
  const rows = allPolicies(state.bkProperty).filter((o) =>
    p.inBook(o.clientId) && renewalOf(o, today).window !== null);
  if (rows.length === 0) return null;
  return (
    <Card as="section" pad="md" labelledBy="ren-prop">
      <SectionHeader level={3} id="ren-prop" title={W.renewalsTitle}
        count={rows.length} />
      <ul className={s["list"]} data-testid="property-renewals">
        {rows.map((o) => {
          const r = renewalOf(o, today);
          return (
            <li key={o.id} className={s["cardHead"]}>
              <a className={s["link"]} href={hrefOf("broker-property", "p",
                o.id)}>{o.clientName}: {o.policyNo}</a>
              <span className={s["sub"]}>{formatDate(o.end, lang)}{" "}
                <StatusPill tone="warn">{say("window", {
                  n: r.window! })}</StatusPill></span>
            </li>);
        })}
      </ul>
    </Card>);
}
