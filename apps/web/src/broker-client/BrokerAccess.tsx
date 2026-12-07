import { useBook } from "../broker-book/hook";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { inviteHref, inviteToken } from "./invite";
import { hasOverdue, inviteReady } from "./scope";
import { canSend, stateToday, type InviteState } from "./state";
import { useLiveBook } from "./useClientView";
import { clientSignInHeads } from "./viewer";
import { useSay } from "./words";
import s from "./client.module.css";

/**
 * Client app access (broker staff, W15a): each household head with
 * whether a premium is paid and the step their app invite has reached
 * (BROKER-STATES: not-sent, sent, opened, account-ready, signed-in,
 * expired). "Send app invite" is offered once a premium is paid, and
 * "Send again" once an invite has expired. The client's own page (W1)
 * can embed the same button. Staff only: the route guard refuses the
 * client seat every path outside `#/client`.
 */
export function BrokerAccess() {
  const say = useSay();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const book = useLiveBook();
  const { mine } = useBook();
  if (state.clientId !== null) return null;
  // A salesperson reads the app access of their own clients only (OB2).
  const heads = mine(clientSignInHeads().map((id) => ({ id,
    clientId: id }))).map((h) => h.id);
  return (
    <main className={s["main"]}>
      <h1 className={s["title"]}>{say("access.title")}</h1>
      <p className={s["lede"]}>{say("access.lede")}</p>
      <table className={s["table"]}>
        <thead><tr>
          <th>{say("access.col.client")}</th>
          <th>{say("access.col.paid")}</th>
          <th>{say("access.col.invite")}</th>
        </tr></thead>
        <tbody>
          {heads.map((id) => {
            const c = book.clients.find((x) => x.id === id);
            if (c === undefined) return null;
            const paid = inviteReady(book, id);
            const late = hasOverdue(book, id);
            const mine = state.brokerInvites[id];
            const seed = book.appInvites.find((a) => a.clientId === id);
            const baseline: InviteState = seed?.state ?? "not-sent";
            const now: InviteState = mine === undefined
              ? (baseline === "sent" || baseline === "opened") &&
                seed?.sentOn !== undefined && stateToday({ clientId: id,
                  token: "", sentOn: seed.sentOn, sentBy: "gm", sends: 1,
                  state: baseline }, book.today) === "expired"
                ? "expired" : baseline
              : stateToday(mine, book.today);
            const resend = now === "expired";
            const sentOn = mine?.sentOn ?? seed?.sentOn ?? book.today;
            return (
              <tr key={id} data-client={id}>
                <td>{c.name}</td>
                <td>{say(paid ? "access.paid" : late ? "access.overdue"
                  : "access.notPaid")}</td>
                <td>
                  <span>{say(`access.status.${now}` as const,
                    { date: formatDate(sentOn, lang) })}</span>{" "}
                  {!paid && canSend(baseline, mine, book.today) && (
                    <>
                      <button type="button" disabled
                        className={`${b["btn"]} ${b["secondary"]}`}
                        aria-label={say("access.sendFor",
                          { name: c.name })}>{say("access.send")}</button>
                      {" "}
                      <span className={s["demo"]} data-testid="invite-why">
                        {say(late ? "access.notYetLate"
                          : "access.notYet")}</span>
                    </>)}
                  {paid && canSend(baseline, mine, book.today) && (
                    <button type="button"
                      className={`${b["btn"]} ${b["secondary"]}`}
                      aria-label={say(resend ? "access.sendAgainFor"
                        : "access.sendFor", { name: c.name })}
                      onClick={() => dispatch({ type: "broker-invite-send",
                        clientId: id, by: state.role, on: book.today,
                        token: inviteToken(id, book.today,
                          (mine?.sends ?? 0) + 1) })}>
                      {say(resend ? "access.sendAgain" : "access.send")}
                    </button>)}
                  {mine !== undefined && now !== "expired" && (
                    <a href={inviteHref(mine.token)}>
                      {say("access.openLink")}</a>)}
                </td>
              </tr>);
          })}
        </tbody>
      </table>
      <p className={s["demo"]}>{say("invite.demo")}</p>
    </main>);
}
