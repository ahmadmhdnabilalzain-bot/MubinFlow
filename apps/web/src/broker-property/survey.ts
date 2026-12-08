import { fils } from "@payroll/engine";
import { totalInsured } from "./rating";
import type { PropertyRisk, Survey } from "./types";

/** AED 10,000,000 in fils: above it a survey is asked for. */
export const SURVEY_ABOVE = fils(1_000_000_000n);
/** AED 5,000,000: a warehouse or factory above it needs sprinklers. */
const SPRINKLER_ABOVE = fils(500_000_000n);

const big = (r: PropertyRisk): boolean =>
  r.activity === "warehouse" || r.activity === "light-factory" ||
  r.activity === "heavy-factory";

/**
 * Whether a risk needs a survey before it is bound, and the
 * recommendations a surveyor would start from. The note is the broker's
 * own words to the company; the staff edit it on the quotation. Pure.
 */
export function surveyFor(r: PropertyRisk): Survey {
  const reasons: string[] = [];
  const recs: string[] = [];
  if (totalInsured(r) >= SURVEY_ABOVE) reasons.push("The total sum " +
    "insured is AED 10,000,000 or more.");
  if (r.activity === "heavy-factory") reasons.push("Heavy " +
    "manufacturing is surveyed before cover starts.");
  if (r.claims3y >= 2) reasons.push("Two or more claims in the last " +
    "three years.");
  for (const l of r.locations) {
    const p = l.protection;
    if (p.civilDefence !== "valid") {
      reasons.push(`${l.label}: the civil defence certificate is ` +
        `${p.civilDefence === "expired" ? "expired" : "not on file"}.`);
      recs.push(`${l.label}: renew the civil defence certificate and ` +
        "send a copy before cover starts.");
    }
    const sum = l.sums.building + l.sums.contents + l.sums.stock +
      l.sums.machinery + l.sums.fitOut;
    if (big(r) && !p.sprinklers && sum >= SPRINKLER_ABOVE) {
      reasons.push(`${l.label}: no sprinklers on a risk above AED ` +
        "5,000,000.");
      recs.push(`${l.label}: fit sprinklers, or agree a fire-fighting ` +
        "plan with the insurer.");
    }
    if (!p.alarms) recs.push(`${l.label}: fit a fire alarm linked to ` +
      "a monitored panel.");
    if (l.building === "warehouse") recs.push(`${l.label}: keep stock ` +
      "off the floor and clear of walls and sprinkler heads.");
    if (l.construction === "steel-panel") recs.push(`${l.label}: check ` +
      "the insulated panels for fire-rated cores.");
  }
  if (r.covers.includes("mb")) recs.push("Keep a service record for " +
    "every machine and test the guards each year.");
  if (r.claims3y > 0) recs.push("Send the cause and the repair for " +
    "each past claim.");
  if (recs.length === 0) recs.push("No recommendations: keep fire " +
    "equipment serviced and records ready.");
  const required = reasons.length > 0;
  const note = required
    ? `A survey is needed before cover starts. ${reasons.join(" ")}`
    : "No survey is needed on what we know. The insurer may still ask.";
  return { required, reasons, note, recommendations: recs };
}
