import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { FilterList, StatusPill } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { slotWord } from "../broker-links/text";
import type { ViewProps } from "../views";
import { brokerBook } from "../broker-commission/source";
import { useBook } from "../broker-book/hook";
import { SLOT_EMP } from "../broker-book/staff";
import { expiryItems, KIND_WORD, listsOf, reminderText, taskText,
  whenWords, type ExpiryItem } from "./model";
import s from "./expiry.module.css";
import { DEMO_LINE, W } from "./words";

/** The seats that open the page. */
export const mayUse = (role: string): boolean =>
  role === "gm" || role === "manager" || role === "employee";

/** The items a seat works on: the documents of the clients in its book
 * (a salesperson's own, everyone's for the manager and the principal
 * broker), each naming the person who holds the client now. */
export function useItems(): ExpiryItem[] {
  const { mine, staffing, nameOf } = useBook();
  return useMemo(() => mine(expiryItems(brokerBook())).map((i) => {
    const slot = staffing.clientStaff(i.clientId).handler;
    return slot === null ? i
      : { ...i, handler: nameOf(SLOT_EMP[slot]) };
  }), [mine, staffing, nameOf]);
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
    <FilterList title={W.title}
      lede={`Emirates IDs, visas and vehicle registrations that expire ` +
        `within 30 days, and those that already have. ${DEMO_LINE}`}
      meta={<span>{`${lists.expiring.length} expiring in 30 days, ` +
        `${lists.expired.length} expired.`}</span>}
      rows={items} rowKey={(i) => i.id}
      searchText={(i) => `${i.clientName} ${i.subject} ${
        KIND_WORD[i.kind]}`}
      segments={[
        { id: "soon", label: W.soon,
          match: (i) => i.days >= 0 },
        { id: "expired", label: W.expired, match: (i) => i.days < 0 }]}
      rowHref={(i) => `#/broker/clients/${i.clientId}`}
      columns={[
        { key: "d", label: W.document, render: (i) =>
          <span>{KIND_WORD[i.kind]}, {i.subject}</span> },
        { key: "c", label: W.client, render: (i) => i.clientName },
        { key: "w", label: W.expires, render: (i) =>
          `${formatDate(i.expiresOn, lang)}, ${whenWords(i.days)}` },
        { key: "h", label: W.handler, render: (i) => slotWord(i.handler) },
        { key: "s", label: W.step, render: (i) => {
          const t = bkExp.tasks[i.id];
          const r = bkExp.reminders[i.id];
          return (
            <span>
              {t !== undefined && <StatusPill tone="ok">{W.taskMade}
              </StatusPill>}{" "}
              {r !== undefined && <StatusPill tone="done">{W.reminded}
              </StatusPill>}
              {t === undefined && r === undefined && W.nothing}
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
                toast.show(`Task made for ${slotWord(i.handler)}: ` +
                  taskText(i),
                  () => dispatch({ type: "bkexp-task-undo", id: i.id }));
              }}>{W.makeTask}</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "bkexp-task-undo",
                id: i.id })}>{W.undoTask}</button>)}
          {bkExp.reminders[i.id] === undefined ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "bkexp-remind", id: i.id,
                  channel: i.channel, stamp,
                  text: reminderText(i, formatDate(i.expiresOn, lang)) });
                toast.show(`Reminder drafted by ${i.channel} (Demo, ` +
                  "nothing was sent)", () => dispatch({
                  type: "bkexp-remind-undo", id: i.id }));
              }}>{W.remind}</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "bkexp-remind-undo",
                id: i.id })}>{W.undoRemind}</button>)}
        </div>)}
      empty={W.empty} />
  );
}
