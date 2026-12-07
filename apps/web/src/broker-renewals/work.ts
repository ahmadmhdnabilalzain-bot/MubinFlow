import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../signoff/helpers";
import { RENEWALS_SECTION } from "./routes";
import { groupTotals, renewalRows, type RenewalGroup } from "./schedule";
import { dayText } from "./words";

/**
 * The producer's bell and To-do for renewals (W2). Only the producer
 * seat (`employee`) gets them, and only while the broker module is on
 * (the registry filters every provider by module). Counts are per
 * group for the whole book: the app has no mapping from the broker's
 * staff codes (PR-01 and the rest) to signed-in people yet, so a row
 * cannot be assigned to one producer here. J1 adds that mapping.
 */
const PAGE = `#/${RENEWALS_SECTION}`;

const WHAT: Partial<Record<RenewalGroup, string>> = {
  d15: "to go in 15 days or less: send the renewal quotation now",
  lapsed: "have lapsed: contact the client about renewing",
};

function producerView(d: DemoData, s: DemoState) {
  if (s.role !== "employee") return null;
  const book = buildBrokerBook();
  const rows = renewalRows(book);
  return { me: meOf(d, s), today: book.today,
    totals: groupTotals(rows) };
}

export function renewalTasks(d: DemoData, s: DemoState): TaskRow[] {
  const v = producerView(d, s);
  if (v === null || v.me === null) return [];
  const me = v.me;
  return v.totals.filter((t) => t.count > 0 && WHAT[t.group] !== undefined)
    .map((t) => {
      const id = `broker-renewals:${t.group}`;
      const text = `${t.count} ${t.count === 1 ? "policy" : "policies"} ${
        WHAT[t.group]}`;
      return { id, assigneeId: me, title: "Renewals to act on",
        detail: text, dueOn: null, dueText: "",
        urgency: "soon", priority: "normal",
        status: "open", completedOn: null,
        source: { kind: "checklist", id }, subjectEmployeeId: null,
        target: PAGE, href: PAGE } satisfies TaskRow;
    });
}

export function renewalNotes(d: DemoData, s: DemoState): NoteRow[] {
  const v = producerView(d, s);
  if (v === null) return [];
  const due = v.totals.find((t) => t.group === "d15");
  if (due === undefined || due.count === 0) return [];
  const on = { iso: v.today, display: dayText(v.today) };
  return [{ id: "note-broker-renewals-d15", assigneeId: v.me,
    createdOn: on, agoText: "Today", level: "action",
    title: "Renewals ending in 15 days",
    body: `${due.count} ${due.count === 1 ? "policy ends" : "policies end"}` +
      " in 15 days or less. Open the renewals page.",
    read: false, source: { kind: "checklist", id: "broker-renewals" },
    target: PAGE, href: PAGE } satisfies NoteRow];
}
