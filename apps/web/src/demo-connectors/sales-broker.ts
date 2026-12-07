import type { OppRow } from "./connector";
import type { Deal } from "./sales";

/**
 * The insurance broker's deals for "Sales system (Demo connector)"
 * (broker edition, DB8): motor and medical cover, in whole fils. Every
 * company is fictional and carries "Demo". A deal moves on a date, so
 * a later run has something to update; the last names a stage no
 * template has, so the log has a problem row.
 *
 * The stage ids of the bank's template ("new", "contacted") are kept
 * on the rows as the FIRST and SECOND open stages: a broker's pipeline
 * template (lead intake, risk assessment, ...) names its own ids, so
 * `brokerStage` reads those two as positions in the pipeline in front
 * of it. Any other stage is passed on unchanged.
 */
export const BROKER_DEALS: readonly Deal[] = [
  { ext: "S-1001", name: "Meridian Demo Foods motor fleet cover",
    value: 18500000, stage: "new", closeBy: "2027-01-31", owner: "hr",
    revisions: [{ from: "2026-11-17", stage: "contacted",
      value: 19250000 }] },
  { ext: "S-1002", name: "Harbour Freight Demo group medical cover",
    value: 42000000, stage: "contacted", closeBy: "2027-02-15",
    owner: "gm" },
  { ext: "S-1003", name: "Palm Court Demo Clinics staff medical cover",
    value: 7600000, stage: "new", closeBy: "2027-01-20", owner: "manager",
    revisions: [{ from: "2026-11-10", value: 8100000 }] },
  { ext: "S-1004", name: "Desert Rose Demo Catering van fleet renewal",
    value: 25500000, stage: "contacted", closeBy: "2027-03-05",
    owner: "hr" },
  { ext: "S-1005", name: "Blue Dune Demo Schools family medical scheme",
    value: 12300000, stage: "new", closeBy: "2027-02-01", owner: "gm",
    revisions: [{ from: "2026-11-24", stage: "contacted" }] },
  { ext: "S-1099", name: "Old Quarter Demo Traders review",
    value: 5000000, stage: "pending-review", closeBy: "2027-01-10",
    owner: "manager" },
];

const POSITION: Readonly<Record<string, number>> = { new: 0,
  contacted: 1 };

/** The row with its stage read as a position in the pipeline `stages`
 * (ids, in order) when that pipeline has no stage of that name. */
export function brokerStage(row: OppRow, stages: readonly string[])
  : OppRow {
  const at = POSITION[row.stage];
  const id = at === undefined ? undefined : stages[at];
  return id === undefined || stages.includes(row.stage) ? row
    : { ...row, stage: id };
}
