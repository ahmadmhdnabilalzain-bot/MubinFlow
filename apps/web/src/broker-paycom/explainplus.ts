import { fils } from "@payroll/engine";
import { money, type Explanation } from "../components/explain/types";
import { EARNING_LABEL } from "./model";

/**
 * A package-built working with the commission as one more step (BK4).
 * The commission is an extra "add" step before the first total, and
 * that total and the result go up by it, so every run of add and less
 * steps still equals the total after it. Later steps are the reader's
 * own (the variance working says its own, variance.ts).
 */
export function plusCommission(e: Explanation, add: bigint,
  text: string = EARNING_LABEL): Explanation {
  if (add === 0n) return e;
  const at = e.steps.findIndex((x) => x.op === "total");
  const up = (v: Explanation["result"]["value"]):
  Explanation["result"]["value"] =>
    v.kind === "money" ? money(fils(v.fils + add)) : v;
  const total = at < 0 ? undefined : e.steps[at]!;
  let carried = false;
  const later = (x: Explanation["steps"][number]):
  Explanation["steps"][number] => {
    // A working that carries its first total forward ("Gross pay" as
    // the first step of the next sum) carries the commission with it.
    const carry = !carried && x.op === "add" && total !== undefined &&
      x.text === total.text && x.value?.kind === "money" &&
      total.value?.kind === "money" && x.value.fils === total.value.fils;
    if (carry) carried = true;
    return carry || (carried && x.op === "total") ? { ...x,
      ...(x.value === undefined ? {} : { value: up(x.value) }) } : x;
  };
  const steps = at < 0 || total === undefined ? e.steps
    : [...e.steps.slice(0, at),
      { text, value: money(fils(add)), op: "add" as const },
      { ...total, ...(total.value === undefined ? {}
        : { value: up(total.value) }) },
      ...e.steps.slice(at + 1).map(later)];
  return { ...e, result: { ...e.result, value: up(e.result.value) },
    steps };
}
