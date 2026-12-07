/* The one config table of fault slip labels. */
import type { FaultLabel } from "./types";

export interface FaultLabelRow {
  readonly label: FaultLabel;
  /** Shown beside the label on screen. */
  readonly meaning: string;
  /** Whether this label means the client was at fault. "unknown" asks
      the handler to confirm. Rules read this, never the meaning text. */
  readonly atFault: "yes" | "no" | "unknown";
}

/* TO BE CONFIRMED BY THE OWNER: every meaning string and every atFault
   value below is a placeholder. The owner confirms them before any
   client sees them. Tests do not depend on the meaning text. */
export const FAULT_LABELS: readonly FaultLabelRow[] = [
  {
    label: "green",
    meaning: "Placeholder: the other party is marked at fault "
      + "(to be confirmed by the owner)",
    atFault: "no",
  },
  {
    label: "red",
    meaning: "Placeholder: you are marked at fault "
      + "(to be confirmed by the owner)",
    atFault: "yes",
  },
  {
    label: "white",
    meaning: "Placeholder: fault is not yet decided "
      + "(to be confirmed by the owner)",
    atFault: "unknown",
  },
];

export function faultRow(
  label: FaultLabel,
  table: readonly FaultLabelRow[] = FAULT_LABELS,
): FaultLabelRow | undefined {
  return table.find((r) => r.label === label);
}
