import { useRef, useState } from "react";
import { useDemo } from "../demo/state";
import { useToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { useBook } from "./hook";
import { unassignedLeads, type QueueLead } from "./queue";
import { SALESPEOPLE } from "./staff";
import { W } from "./words";
import s from "./book.module.css";

/** A lead as the queue shows it. */
export interface NewLead extends QueueLead {
  name: string;
  source: string;
  /** The first line says where an online lead came from. */
  note: string;
}

/** "Campaign: <name>", "Online, open link" or the lead's source. */
function fromWhere(l: NewLead): string {
  const first = l.note.split("\n")[0] ?? "";
  if (/^(Campaign: .+|Online, open link)$/.test(first)) return first;
  return l.source === "online-quote" ? W.sourceOnline : l.source;
}

/**
 * "New leads to assign" (broker edition, OB1): the leads nobody owns,
 * from the online quote journeys and campaigns, with "Share out evenly"
 * (round robin among the salespeople, the same order every time) and a
 * per-lead assignment. For the principal broker and the sales team
 * manager only: any other seat gets nothing.
 */
export function NewLeads(p: { leads: readonly NewLead[] }) {
  const { canAssign, me, nameOf } = useBook();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [pick, setPick] = useState<Record<string, string>>({});
  // The block shows once there is something to share out, and stays
  // (at 0, "No new leads are waiting") after the last one is given; a
  // page that opens with nothing waiting does not draw an empty block.
  const had = useRef(false);
  if (!canAssign || state.readOnly === true) return null;
  const queue = unassignedLeads(p.leads);
  if (queue.length > 0) had.current = true;
  if (!had.current) return null;
  const on = data.payCalendar().asOf;
  const give = (id: string): void => {
    const to = pick[id] ?? "";
    if (to === "") return;
    dispatch({ type: "book-assign", kind: "lead", recordId: id, to,
      reason: W.quickReason, by: me, on });
    toast.show(W.givenTo(nameOf(to)));
  };
  const share = (): void => {
    dispatch({ type: "book-share-out", by: me, on });
    toast.show(W.shared(queue.length));
  };
  return (
    <section className={s.queue} aria-label={W.queueTitle}
      data-testid="new-leads">
      <div className={s.head}>
        <h2 className={s.title}>{W.queueTitle} ({queue.length})</h2>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={queue.length === 0} onClick={share}>{W.share}</button>
      </div>
      <p className={s.held}>{W.queueLede} {W.shareNote}</p>
      {queue.length === 0 ? <p className={s.none}>{W.queueNone}</p> : (
        <ul className={s.list}>
          {queue.map((l) => (
            <li key={l.id} className={s.item}>
              <span className={s.who}><strong>{l.name}</strong>
                <small>{fromWhere(l)}</small></span>
              <span className={s.row}>
                <label className={s.field}>
                  <span className="visually-hidden">{W.person}: {l.name}
                  </span>
                  <select value={pick[l.id] ?? ""}
                    onChange={(e) => setPick({ ...pick,
                      [l.id]: e.target.value })}>
                    <option value="">{W.pickOne}</option>
                    {SALESPEOPLE.map((x) => <option key={x.emp}
                      value={x.emp}>{nameOf(x.emp)}, {x.job}</option>)}
                  </select></label>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  disabled={(pick[l.id] ?? "") === ""}
                  onClick={() => give(l.id)}>{W.assign}</button>
              </span>
            </li>))}
        </ul>)}
    </section>
  );
}
