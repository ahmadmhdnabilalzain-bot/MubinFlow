import type { GrantId } from "./seats";

/**
 * The broker's words for two seat names (broker edition, B4). A broker
 * has offices, not branches, and the brief avoids compliance wording.
 * The bank's labels stay in seats.ts; `seatWords` picks these while the
 * broker is the active company. Arabic stays as shipped for now.
 */
export const BROKER_SEAT_LABELS: Readonly<Partial<Record<GrantId, string>>> =
  {
    branch_manager: "Office manager",
    compliance_officer: "Risk and conduct officer",
  };
