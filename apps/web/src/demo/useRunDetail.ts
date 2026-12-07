import { use, useMemo } from "react";
import { loadRunSource } from "./data/run-load";
import type { RunDetail } from "./data/run-types";
import { heldOutIds } from "../payfx/hold";
import { cutsOf } from "../payfx/selpay";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import { useDemo } from "./state";
import { applyCommission } from "../broker-paycom/run";

/**
 * The pay run in detail for the current demo state (the IBANs entered
 * so far, and any salary hold: a held person leaves the file and joins
 * "held out", rebuilt through the same engine and file code). Suspends
 * on first use while the chunk loads.
 */
export function useRunDetail(): RunDetail {
  const source = use(loadRunSource());
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { state, data } = useDemo();
  const held = useMemo(() => new Map(state.salaryHolds.filter((h) =>
    heldOutIds(data, state).includes(h.employeeId))
    .map((h) => [h.employeeId, h.reason])), [state, data]);
  const cuts = useMemo(() => cutsOf(data, state), [state.selPay, data]);
  const run = useMemo(() => fx === null || (held.size === 0 &&
    cuts.size === 0) ? source.at(state.ibans) : cuts.size > 0
    ? fx.splitRun(state.ibans, held, cuts)
    : fx.holdRun(state.ibans, held),
  [source, fx, state.ibans, held, cuts]);
  // Commission added by HR (a broker's producers and handlers). The
  // same object comes back until some is added, so no other company's
  // pay run moves.
  const added = state.brokerPayCom?.added ?? null;
  return useMemo(() => applyCommission(run, added === null ? null
    : added.lines), [run, added]);
}
