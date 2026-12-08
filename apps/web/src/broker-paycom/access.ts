import type { DemoState } from "../demo/state";

/**
 * Who adds commission to the pay run: HR and the principal broker (the
 * two seats that run the pay run). Who reads the performance page: the
 * principal broker and the sales team manager.
 */
type Seat = Pick<DemoState, "role" | "readOnly">;

export const mayAdd = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

export const maySeeCard = (s: Pick<DemoState, "role">): boolean =>
  s.role === "hr" || s.role === "gm";

/** The office managers (branch manager seat) are managers too, but
 * they are not the sales team manager: they never read it. */
export const maySeePerformance = (
  s: Pick<DemoState, "role" | "seatGrants">): boolean =>
  s.role === "gm" || (s.role === "manager" &&
    !s.seatGrants.includes("branch_manager"));
