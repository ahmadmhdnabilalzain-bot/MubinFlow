import { useDemo, type Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { book } from "./source";
import type { GmStamp } from "./state";
import { mayOpen } from "./seats";

/** The state, the demo's day and the stamp every step carries. */
export function useGm() {
  const { data, state, dispatch } = useDemo();
  const today = book().today;
  const stamp: GmStamp = { by: personFor(data, state.role),
    role: state.role as Role, on: today };
  return { state, dispatch, today, stamp, readOnly: state.readOnly,
    allowed: mayOpen(state.role) };
}
