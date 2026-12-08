import { use, useMemo } from "react";
import { useOptionalDemo } from "../../demo/state";
import { moreWithCommission } from "../../broker-paycom/more";
import { useCommissionAdded } from "../../broker-paycom/use";
import type { MoreSource } from "./source";

let pending: Promise<MoreSource> | null = null;

/** The data loads as its own chunk, once. */
export function loadMoreSource(): Promise<MoreSource> {
  if (pending === null) {
    const p = import("./source").then((m) => m.buildMoreSource());
    void p.then((value) => Object.assign(p, { status: "fulfilled", value }));
    pending = p;
  }
  return pending;
}

/** Suspends the first time; the Reports router wraps it in Suspense. */
export function useMoreSource(): MoreSource {
  const base = use(loadMoreSource());
  const added = useCommissionAdded();
  const data = useOptionalDemo()?.data;
  // The brief and the board pack with the broker's commission on the
  // October run (broker-paycom/more.ts); the same object until then.
  return useMemo(() => data === undefined ? base
    : moreWithCommission(base, added, data), [base, added, data]);
}
