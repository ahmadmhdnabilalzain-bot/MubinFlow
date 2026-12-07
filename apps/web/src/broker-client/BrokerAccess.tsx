import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { inviteHref, inviteToken } from "./invite";
import { hasPaid } from "./scope";
import { brokerBook, clientSignInHeads } from "./viewer";
import { useSay } from "./words";
import s from "./client.module.css";

/**
 * Client app access (broker staff, W15a): each household head with
 * whether a premium is paid and the state of their app invite. The
 * "Send app invite" button is offered once a premium is paid; the
 * client's own page (W1) embeds the same button. Staff only: the route
 * guard refuses the client seat every path outside `#/client`.
 */
export function BrokerAccess() {
  const say = useSay();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const book = brokerBook();
  if (state.clientId !== null) return null;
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
          {clientSignInHeads().map((id) => {
            const c = book.clients.find((x) => x.id === id);
            if (c === undefined) return null;
            const paid = hasPaid(book, id);
            const inv = state.brokerInvites[id];
            return (
              <tr key={id} data-client={id}>
                <td>{c.name}</td>
                <td>{say(paid ? "access.paid" : "access.notPaid")}</td>
                <td>
                  {inv === undefined ? (
                    <button type="button" disabled={!paid}
                      className={`${b["btn"]} ${b["secondary"]}`}
                      aria-label={say("access.sendFor", { name: c.name })}
                      title={paid ? undefined : say("access.needPay")}
                      onClick={() => dispatch({ type: "broker-invite-send",
                        clientId: id, by: state.role, on: book.today,
                        token: inviteToken(id, book.today) })}>
                      {say("access.send")}</button>
                  ) : (<>
                    <span>{say(`access.status.${inv.status}` as const,
                      { date: formatDate(inv.sentOn, lang) })}</span>{" "}
                    <a href={inviteHref(inv.token)}>
                      {say("access.openLink")}</a>
                  </>)}
                </td>
              </tr>);
          })}
        </tbody>
      </table>
      <p className={s["demo"]}>{say("invite.demo")}</p>
    </main>);
}
