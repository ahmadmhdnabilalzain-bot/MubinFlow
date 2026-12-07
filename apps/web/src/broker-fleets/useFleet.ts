import { useMemo } from "react";
import { useDemo, type Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { brokerBookIfBroker } from "../demo/data/adapter";
import type { FleetStamp } from "./state";

/** The state, the demo's day and the stamp every step carries. */
export function useFleet() {
  const { data, state, dispatch } = useDemo();
  const book = useMemo(() => brokerBookIfBroker(), []);
  const today = book?.today ?? "";
  const stamp: FleetStamp = { by: personFor(data, state.role),
    role: state.role as Role, on: today };
  return { state, dispatch, book, today, stamp,
    readOnly: state.readOnly };
}
