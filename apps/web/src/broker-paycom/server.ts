import { fils, type Fils } from "@payroll/engine";
import type { RunDetail } from "../demo/data/run-types";
import type { PayComAdded } from "./state";

/**
 * The server check (payrun/ServerCheck.tsx) works the run out again
 * from the stored records, which hold no commission. So the screen's
 * run is compared as it was before the commission HR added: the same
 * people and figures the server has. Nothing changes while none is
 * added.
 */
export const COMMISSION_LEFT_OUT = "Commission added to this pay run " +
  "is not in the stored records, so it is left out of this comparison.";

export function beforeCommission(d: RunDetail, added: PayComAdded | null)
  : { net: Fils; people: { id: string; name: string; net: Fils }[] } {
  const by = new Map((added?.lines ?? []).map((l) => [l.employeeId,
    BigInt(l.amount)]));
  const total = [...by.values()].reduce((n, a) => n + a, 0n);
  return { net: fils(d.totals.net - total),
    people: d.people.map((p) => ({ id: p.id, name: p.name,
      net: fils(p.net - (by.get(p.id) ?? 0n)) })) };
}
