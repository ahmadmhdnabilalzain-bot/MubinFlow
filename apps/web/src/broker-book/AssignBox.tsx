import { useState } from "react";
import { useDemo } from "../demo/state";
import { useToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { useBook } from "./hook";
import { assignError, type AssignLine } from "./state";
import { PRODUCER_SLOTS, HANDLER_SLOTS, SALESPEOPLE, empOfSlot,
  type StaffSlot } from "./staff";
import { W } from "./words";
import s from "./book.module.css";

/**
 * "Assign to" on a lead, an opportunity or a client (broker edition,
 * OB1). Only the principal broker and the sales team manager see it.
 * A client takes a producer and/or an account handler; a lead or an
 * opportunity takes one salesperson. A short reason is required and
 * every assignment writes an audit line. The record moves at once:
 * the new owner sees it in their book, with a task for a lead.
 */
export function AssignBox(p: { kind: AssignLine["kind"]; recordId: string;
  /** Who has it now, in words, or "" when nobody. */
  heldBy: string }) {
  const { canAssign, me, nameOf } = useBook();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!canAssign || state.readOnly === true) return null;
  const client = p.kind === "client";
  const people = (slots: readonly string[]) => SALESPEOPLE.filter((x) =>
    slots.includes(x.slot));
  const opt = (emp: string, job: string) =>
    <option key={emp} value={emp}>{nameOf(emp)}, {job}</option>;
  const go = (): void => {
    const to = client ? (first !== "" ? first : second) : first;
    const also = client && first !== "" && second !== "" ? second
      : undefined;
    const a = { type: "book-assign" as const, kind: p.kind,
      recordId: p.recordId, to, ...(also === undefined ? {} : {
        alsoTo: also }), reason, by: me,
    on: data.payCalendar().asOf };
    const why = to === "" ? W.pickOne : assignError(a);
    if (why !== null) { setError(why); return; }
    dispatch(a);
    setError(null);
    setReason("");
    toast.show(W.givenTo([to, ...(also === undefined ? [] : [also])]
      .map(nameOf).join(" and ")));
  };
  return (
    <div className={s.box} data-testid="assign-box">
      <p className={s.held}>{p.heldBy === "" ? W.nobody
        : W.heldBy(p.heldBy)}</p>
      <div className={s.row}>
        {client ? (<>
          <label className={s.field}>{W.producer}
            <select value={first} onChange={(e) => setFirst(e.target.value)}>
              <option value="">{W.keep}</option>
              {people(PRODUCER_SLOTS).map((x) => opt(x.emp, x.job))}
            </select></label>
          <label className={s.field}>{W.handler}
            <select value={second}
              onChange={(e) => setSecond(e.target.value)}>
              <option value="">{W.keep}</option>
              {people(HANDLER_SLOTS).map((x) => opt(x.emp, x.job))}
            </select></label></>) : (
          <label className={s.field}>{W.person}
            <select value={first} onChange={(e) => setFirst(e.target.value)}>
              <option value="">{W.pickOne}</option>
              {SALESPEOPLE.map((x) => opt(x.emp, x.job))}
            </select></label>)}
        <label className={`${s.field} ${s.grow}`}>{W.reason}
          <input type="text" value={reason} maxLength={140}
            placeholder={W.reasonHint}
            onChange={(e) => setReason(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={go}>{W.assignTo}</button>
      </div>
      {error === null ? null : <p className={s.error} role="alert">
        {error}</p>}
    </div>
  );
}

/** The roster people behind a client's two slots, in words. */
export function heldByWords(staff: { producer: StaffSlot | null;
  handler: StaffSlot | null }, nameOf: (emp: string) => string): string {
  return [staff.producer, staff.handler].filter((x): x is StaffSlot =>
    x !== null).map((slot) => nameOf(empOfSlot(slot))).join(" and ");
}
