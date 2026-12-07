import type { DemoState } from "../demo/state";
import { plural } from "../time/words";

/**
 * Who opens the broker's commission pages: the principal broker (the
 * General manager seat) and the back office (the finance officer and
 * accountant seats). Every other seat, the IT manager and every
 * company that is not a broker are refused. Who signs a statement off:
 * the principal broker only (BROKER.md). The finance officer and the
 * accountant prepare: they mark lines and mark commission as received.
 */
type Seat = Pick<DemoState, "role" | "seatGrants">;

export const mayUse = (s: Seat): boolean => s.role === "gm" ||
  s.seatGrants.some((g) => g === "finance_officer" || g === "accountant");

export const maySign = (s: Seat): boolean => s.role === "gm";

export const SIGN_REASON = "Only the principal broker signs off a " +
  "statement.";

export interface SignRule {
  /** The Sign off button is on the page. */
  show: boolean;
  enabled: boolean;
  /** Why it is missing or disabled; null when it can be pressed. */
  reason: string | null;
}

/** The sign-off button for one statement: shown, enabled, and why not. */
export function signRule(s: Seat & Pick<DemoState, "readOnly">,
  signable: boolean, open: number): SignRule {
  if (s.readOnly || !maySign(s)) {
    return { show: false, enabled: false, reason: SIGN_REASON };
  }
  if (!signable) {
    return { show: true, enabled: false,
      reason: open > 0
        ? `${plural(open, "line needs", "lines need")} a step first.`
        : "The totals do not tie out yet." };
  }
  return { show: true, enabled: true, reason: null };
}
