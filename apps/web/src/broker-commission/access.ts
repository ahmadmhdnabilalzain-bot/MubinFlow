import type { DemoState } from "../demo/state";

/**
 * Who opens the broker's commission pages: the principal broker (the
 * General manager seat) and the back office (the finance officer and
 * accountant seats). Every other seat, the IT manager and every
 * company that is not a broker are refused. Who signs a statement off:
 * the principal broker and the finance officer; the accountant
 * prepares and resolves but does not sign.
 */
type Seat = Pick<DemoState, "role" | "seatGrants">;

export const mayUse = (s: Seat): boolean => s.role === "gm" ||
  s.seatGrants.some((g) => g === "finance_officer" || g === "accountant");

export const maySign = (s: Seat): boolean => s.role === "gm" ||
  s.seatGrants.includes("finance_officer");
