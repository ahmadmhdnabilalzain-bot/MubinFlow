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

/* Plain demo wording for the three fault slip colours. It reads the
   sample police report and claims no authority's rules; the rules in
   the product read `atFault`, never the meaning text. */
export const FAULT_DEMO_NOTE = "Demo: as written on the sample police report";

export const FAULT_LABELS: readonly FaultLabelRow[] = [
  {
    label: "green",
    meaning: "the other driver was at fault",
    atFault: "no",
  },
  {
    label: "red",
    meaning: "our client was at fault",
    atFault: "yes",
  },
  {
    label: "white",
    meaning: "fault shared or not yet known",
    atFault: "unknown",
  },
];

export function faultRow(
  label: FaultLabel,
  table: readonly FaultLabelRow[] = FAULT_LABELS,
): FaultLabelRow | undefined {
  return table.find((r) => r.label === label);
}
