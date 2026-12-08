import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import { Button } from "../ui/Button";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { hrefOf } from "../demo/route";
import { allPolicies } from "./state";
import { newQuote, headline, type PropertyQuote } from "./quote";
import { renewalOf, waitingRequests, clientRefOf } from "./view";
import { QUOTE_STATUS, LINE_NAME, say, W } from "./words";
import { useProperty } from "./useProperty";
import s from "./property.module.css";

const href = (...rest: string[]): string => hrefOf("broker-property", ...rest);

/** `#/broker-property`: the requests to quote, the quotations, the
 * policies with their renewal days and the claims, for the seat's own
 * book (a salesperson sees their own, the manager sees all). */
export function Overview() {
  const { lang } = useLocale();
  const x = useProperty();
  const { p, today } = x;
  const day = (iso: string): string => formatDate(iso, lang);
  const policies = allPolicies(p).filter((o) => x.inBook(o.clientId,
    null));
  const requests = waitingRequests(p).filter((r) =>
    x.inBook(r.clientId, r.leadId));
  const quotes = Object.values(p.quotes).filter((q) => x.inBook(
    q.clientRef.startsWith("prospect:") ? null : q.clientRef,
    p.requests.find((r) => r.id === q.requestId)?.leadId ?? null))
    .sort((a, b) => b.id.localeCompare(a.id));
  const due = policies.filter((o) => renewalOf(o, today).window !== null);
  const open = p.claims.filter((c) => c.status !== "settled" &&
    policies.some((o) => o.id === c.policyId));
  const prepare = (id: string): void => {
    const r = p.requests.find((y) => y.id === id);
    if (r === undefined) return;
    const qid = `pq-${String(p.next.quote).padStart(4, "0")}`;
    const q: PropertyQuote = newQuote({ id: qid, clientRef:
      clientRefOf(r), clientName: r.company, requestId: r.id,
    oppId: r.oppId, risk: r.risk, createdOn: today, by: x.me });
    x.dispatch({ type: "bkp-quote-put", q, step: "create", by: x.me,
      on: today });
    window.location.hash = href("q", qid);
  };
  return (
    <div className={s["stack"]}>
      <div>
        <h1 className={s["title"]}>{W.staffTitle}</h1>
        <p className={s["lede"]}>{W.staffLede}</p>
      </div>
      <dl className={s["figures"]}>
        <div className={s["figure"]}><dt>{W.figRequests}</dt>
          <dd data-testid="fig-requests">{requests.length}</dd></div>
        <div className={s["figure"]}><dt>{W.figQuotes}</dt>
          <dd>{quotes.filter((q) => q.status === "issued" ||
            q.status === "shared" || q.status === "draft").length}</dd>
        </div>
        <div className={s["figure"]}><dt>{W.figPolicies}</dt>
          <dd>{policies.length}</dd></div>
        <div className={s["figure"]}><dt>{W.figRenewals}</dt>
          <dd>{due.length}</dd></div>
        <div className={s["figure"]}><dt>{W.figClaims}</dt>
          <dd>{open.length}</dd></div>
      </dl>
      <section aria-labelledby="pr-req" className={s["inner"]}>
        <h2 id="pr-req" className={s["h2"]}>{W.requests}</h2>
        {requests.length === 0 ? <p className={s["note"]}>
          {W.requestsNone}</p> : (
          <ul className={s["list"]} data-testid="property-requests">
            {requests.map((r) => (
              <li key={r.id} className={s["card"]}>
                <div className={s["cardHead"]}>
                  <span className={s["name"]}>{r.company}</span>
                  <StatusPill tone="neutral">{LINE_NAME[r.risk.line]}
                  </StatusPill></div>
                <p className={s["sub"]}>{r.summary}</p>
                <div className={s["row"]}>
                  <Button variant="primary" disabled={x.readOnly}
                    onClick={() => prepare(r.id)}>{W.startQuote}
                  </Button>
                  <span className={s["sub"]}>{day(r.on)}</span></div>
              </li>))}
          </ul>)}
      </section>
      <section aria-labelledby="pr-q" className={s["inner"]}>
        <h2 id="pr-q" className={s["h2"]}>{W.quotations}</h2>
        {quotes.length === 0 ? <p className={s["note"]}>
          {W.quotationsNone}</p> : (
          <div className={s["tableWrap"]}>
            <table className={s["table"]} data-testid="property-quotes">
              <thead><tr><th>{W.number}</th><th>{W.client}</th>
                <th>{W.status}</th><th className={s["num"]}>
                  {W.premium}</th></tr></thead>
              <tbody>{quotes.map((q) => {
                const h = headline(q);
                return (
                  <tr key={q.id}>
                    <td><a className={s["link"]} href={href("q", q.id)}>
                      {q.id}</a></td>
                    <td>{q.clientName}</td>
                    <td>{QUOTE_STATUS[q.status]}{q.survey.required &&
                      <> · {W.survey}</>}</td>
                    <td className={s["num"]}>{h === null ? "-"
                      : <Money value={h.totalFils} size="sm" />}</td>
                  </tr>);
              })}</tbody>
            </table>
          </div>)}
      </section>
      <section aria-labelledby="pr-pol" className={s["inner"]}>
        <h2 id="pr-pol" className={s["h2"]}>{W.policies}</h2>
        {policies.length === 0 ? <p className={s["note"]}>
          {W.policiesNone}</p> : (
          <div className={s["tableWrap"]}>
            <table className={s["table"]} data-testid="property-policies">
              <thead><tr><th>{W.number}</th><th>{W.client}</th>
                <th>{W.insurer}</th><th>{W.renews}</th>
                <th className={s["num"]}>{W.premium}</th></tr></thead>
              <tbody>{policies.map((o) => {
                const r = renewalOf(o, today);
                return (
                  <tr key={o.id}>
                    <td><a className={s["link"]} href={href("p", o.id)}>
                      {o.policyNo}</a></td>
                    <td>{o.clientName}</td><td>{o.insurerName}</td>
                    <td>{day(o.end)}{r.window !== null && <>{" "}
                      <StatusPill tone="warn">
                        {say("window", { n: r.window })}</StatusPill></>}
                    </td>
                    <td className={s["num"]}>
                      <Money value={o.totalFils} size="sm" /></td>
                  </tr>);
              })}</tbody>
            </table>
          </div>)}
      </section>
    </div>);
}
