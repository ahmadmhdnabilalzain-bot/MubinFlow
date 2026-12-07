import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { FilterList, StatusPill } from "../ui/templates";
import { useToast } from "../ui/Toast";
import type { ViewProps } from "../views";
import { brokerBook } from "../broker-commission/source";
import { expiryItems, KIND_WORD, listsOf, reminderText, taskText,
  whenWords, type ExpiryItem } from "./model";
import s from "./expiry.module.css";

export const DEMO_LINE = "Demo: dates are sample data. Reminders are " +
  "drafted here and not sent.";

/** The seats that open the page. */
export const mayUse = (role: string): boolean =>
  role === "gm" || role === "manager" || role === "employee";

/** The items a seat works on: a handler's own clients, others all. */
export function useItems(): ExpiryItem[] {
  const { state } = useDemo();
  return useMemo(() => {
    const all = expiryItems(brokerBook());
    // The principal broker and the sales manager see every client.
    return state.role === "employee" ? all.filter((i) => i.mine) : all;
  }, [state.role]);
}

/** `#/broker-expiry/list`: expiring in 30 days, and expired. */
export function BrokerExpiryView(p: ViewProps) {
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const mc = useMakerChecker();
  const toast = useToast();
  const items = useItems();
  const { bkExp } = state;
  if (!mayUse(state.role)) return <Outside />;
  if (p.rest[0] !== undefined && p.rest[0] !== "list") return <Outside />;
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const can = !state.readOnly;
  const lists = listsOf(items);
  return (
    <FilterList title="Documents expiring"
      lede={`Emirates IDs, visas and vehicle registrations that expire ` +
        `within 30 days, and those that already have. ${DEMO_LINE}`}
      meta={<span>{`${lists.expiring.length} expiring in 30 days, ` +
        `${lists.expired.length} expired.`}</span>}
      rows={items} rowKey={(i) => i.id}
      searchText={(i) => `${i.clientName} ${i.subject} ${
        KIND_WORD[i.kind]}`}
      segments={[
        { id: "soon", label: "Expiring in 30 days",
          match: (i) => i.days >= 0 },
        { id: "expired", label: "Expired", match: (i) => i.days < 0 }]}
      rowHref={(i) => `#/broker/clients/${i.clientId}`}
      columns={[
        { key: "d", label: "Document", render: (i) =>
          <span>{KIND_WORD[i.kind]}, {i.subject}</span> },
        { key: "c", label: "Client", render: (i) => i.clientName },
        { key: "w", label: "Expires", render: (i) =>
          `${formatDate(i.expiresOn, lang)}, ${whenWords(i.days)}` },
        { key: "h", label: "Handler", render: (i) => i.handler },
        { key: "s", label: "Step", render: (i) => {
          const t = bkExp.tasks[i.id];
          const r = bkExp.reminders[i.id];
          return (
            <span>
              {t !== undefined && <StatusPill tone="ok">Task made
              </StatusPill>}{" "}
              {r !== undefined && <StatusPill tone="done">Reminder drafted
              </StatusPill>}
              {t === undefined && r === undefined && "Nothing yet"}
              {r !== undefined && <span className={s.note}>{` ${r.text}`}
              </span>}
            </span>);
        } },
      ]}
      rowActions={(i) => !can ? null : (
        <div className={s.row}>
          {bkExp.tasks[i.id] === undefined ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "bkexp-task", id: i.id,
                  handler: i.handler, stamp });
                toast.show(`Task made for ${i.handler}: ${taskText(i)}`,
                  () => dispatch({ type: "bkexp-task-undo", id: i.id }));
              }}>Make a task for the handler</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "bkexp-task-undo",
                id: i.id })}>Undo the task</button>)}
          {bkExp.reminders[i.id] === undefined ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "bkexp-remind", id: i.id,
                  channel: i.channel, stamp,
                  text: reminderText(i, formatDate(i.expiresOn, lang)) });
                toast.show(`Reminder drafted by ${i.channel} (Demo, ` +
                  "nothing was sent)", () => dispatch({
                  type: "bkexp-remind-undo", id: i.id }));
              }}>Draft a reminder (Demo)</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "bkexp-remind-undo",
                id: i.id })}>Undo the reminder</button>)}
        </div>)}
      empty="Nothing is expiring in the next 30 days." />
  );
}
