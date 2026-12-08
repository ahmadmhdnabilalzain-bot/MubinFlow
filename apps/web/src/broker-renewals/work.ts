import { buildBrokerBook } from "./source";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { viewOf } from "../broker-book/view";
import { meOf } from "../payrun/flow/view";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { renewalRows, renewalsWaitingFor, type RenewalRow } from "./schedule";
import { RENEWALS_HREF } from "./routes";
import { dayText, RENEWAL_STATE_WORD } from "./words";

/**
 * The producer's renewal work as bell notes and To-do rows. One selector
 * (`waiting`) feeds both, so the bell, the To-do and the page agree. The
 * producer seat is `employee`; every other seat gets nothing. Titles
 * hold the client and the policy number, never an amount. Everything is
 * derived from the broker data set and the demo clock, so the same day
 * gives the same ids.
 */
const PRODUCER = "employee";

export function waiting(d: DemoData, s: DemoState): RenewalRow[] {
  if (s.role !== PRODUCER) return [];
  const book = buildBrokerBook();
  // Only the seat's own clients (broker-book, OB2): a salesperson is
  // not given the other book's renewals as tasks or bell notices.
  const mine = viewOf(d, s).book;
  return renewalsWaitingFor(renewalRows(book), PRODUCER)
    .filter((r) => mine.client(r.clientId));
}

const detailOf = (r: RenewalRow): string =>
  `${r.policyNo}, ${RENEWAL_STATE_WORD[r.state]}. Open Renewals.`;

export function renewalTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  return waiting(d, s).map((r) => {
    const row = sessionTask(me, `brk-ren-task:${r.policyId}`,
      `Renewal: ${r.clientName}, ${r.line} cover`, detailOf(r), r.end,
      RENEWALS_HREF);
    return { ...row, dueOn: { iso: r.end, display: dayText(r.end) } };
  });
}

/** The bell carries the urgent rows only: 15 days to go, or lapsed. */
export function renewalNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  return waiting(d, s)
    .filter((r) => r.group === "d15" || r.group === "lapsed")
    .map((r) => longNote(sessionNote(me, `brk-ren-ask:${r.policyId}:${me}`,
      r.end, r.group === "lapsed"
        ? "A policy has lapsed" : "A policy ends within 15 days",
      `${r.clientName}, ${detailOf(r)}`, RENEWALS_HREF), r.end));
}

/** The note with its date written out ("26 October 2026"). */
const longNote = (n: NoteRow, iso: string): NoteRow =>
  ({ ...n, createdOn: { iso, display: dayText(iso) } });
