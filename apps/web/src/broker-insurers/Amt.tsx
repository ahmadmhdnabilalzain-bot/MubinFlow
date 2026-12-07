import type { Fils } from "@payroll/engine";
import { Money } from "../ui/Money";

/** An amount that may be a credit: a minus sign when it is negative,
 * no plus sign when it is not (a receipt is not a "change"). */
export function Amt(p: { v: Fils; size?: "sm" | "md" }) {
  return <Money value={p.v} size={p.size ?? "sm"} signed={p.v < 0n} />;
}
