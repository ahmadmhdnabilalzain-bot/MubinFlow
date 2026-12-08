import { useMemo, useState } from "react";
import { useBook } from "../broker-book/hook";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { deskNow, msToInstant } from "./clock";
import { BROKER_NOW, deskBook } from "./source";
import { countsOf } from "./rows";
import { deskRowsOf } from "./world";
import type { MedSlice } from "../broker-medical-claims/state";
import type { DeskSlice, DeskStamp } from "./state";

/** The roles that work claims: principal broker, sales managers,
 * producers and account handlers (existing seats, none added). */
export const DESK_ROLES = ["gm", "manager", "employee"] as const;

/**
 * What every desk page reads: the data set, the story, the demo clock
 * (fixed when the page opens, so a list does not shift under a press),
 * the rows and a stamp for the next entry.
 */
export function useDesk() {
  const { data, state, dispatch } = useDemo();
  const book = deskBook();
  const [now] = useState(() => deskNow(BROKER_NOW,
    typeof performance === "undefined" ? 0 : performance.now()));
  const story: DeskSlice & MedSlice = state;
  const { book: mine } = useBook();
  // A salesperson works the claims of their own clients (OB1).
  const every = useMemo(() => deskRowsOf(state, now), [state, now]);
  const rows = useMemo(() => every.filter((r) =>
    mine.client(r.claim.clientId)), [every, mine]);
  const counts = useMemo(() => countsOf(rows), [rows]);
  const stamp = (): DeskStamp => ({ by: personFor(data, state.role),
    role: state.role, at: msToInstant(now) });
  const allowed = (DESK_ROLES as readonly string[]).includes(state.role);
  /** The client of a claim held by another book (for the refusal). */
  const ownerOf = (id: string): string | null =>
    every.find((r) => r.claim.id === id)?.claim.clientId ?? null;
  return { book, state, story, dispatch, now, rows, counts, stamp, ownerOf,
    allowed, readOnly: state.readOnly };
}
export type Desk = ReturnType<typeof useDesk>;
