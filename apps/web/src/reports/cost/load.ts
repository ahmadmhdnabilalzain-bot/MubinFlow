import { use, useMemo } from "react";
import { useOptionalDemo } from "../../demo/state";
import { costWithCommission } from "../../broker-paycom/views";
import { useCommissionAdded } from "../../broker-paycom/use";
import type { CostSource } from "./source";

let pending: Promise<CostSource> | null = null;

/** The cost data loads as its own chunk, once (the engine runs). */
export function loadCostSource(): Promise<CostSource> {
  if (pending === null) {
    const p = import("./source").then((m) => m.buildCostSource());
    void p.then((value) => Object.assign(p, { status: "fulfilled", value }));
    pending = p;
  }
  return pending;
}

/** Suspends the first time; the Reports router wraps it in Suspense. */
export function useCostSource(): CostSource {
  const base = use(loadCostSource());
  const added = useCommissionAdded();
  const data = useOptionalDemo()?.data;
  // October's cost with the broker's commission (broker-paycom/views.ts).
  return useMemo(() => data === undefined ? base
    : costWithCommission(base, added, data), [base, added, data]);
}
