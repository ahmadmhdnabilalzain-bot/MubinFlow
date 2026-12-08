import type { PortalPolicy } from "../broker-portal/scope";
import { norm } from "./parse";
import type { CoverLine } from "./source";

/**
 * Which policy a question is about, and what to call it. A question that
 * names a kind (medical, health, motor, car, fleet, group) is answered
 * from that kind; when none is named every live policy is answered, each
 * with its name in its first line. A policy is called by what the page
 * shows ("your family medical policy"), never by its reference.
 */
const MEDICAL = ["medical", "health", "hospital", "dental", "maternity",
  "family", "group", "staff", "deductible", "co-pay", "copay"];
const HOME = ["home", "house", "flat", "apartment", "villa", "contents",
  "laptop", "jewellery", "burglary", "theft", "flood", "domestic helper",
  "maid", "tenant"];
const MOTOR = ["motor", "car", "vehicle", "fleet", "windscreen", "garage"];

const has = (w: string, xs: readonly string[]): boolean =>
  xs.some((x) => w.includes(` ${x}`));

/** The lines of cover a question names (none, one or both). */
export function linesIn(q: string): CoverLine[] {
  const w = norm(q);
  return [...(has(w, MEDICAL) ? ["medical" as const] : []),
    ...(has(w, MOTOR) ? ["motor" as const] : []),
    ...(has(w, HOME) ? ["home" as const] : [])];
}

const BARE: Record<string, string> = {
  motor_comprehensive: "car policy", motor_third_party: "car policy",
  home: "home policy", medical_individual: "medical policy",
  medical_family:
    "family medical policy", medical_group: "group medical policy" };

/** "family medical policy" (no "your"; a sentence adds its own). */
export const bareName = (p: Pick<PortalPolicy, "kind">): string =>
  BARE[p.kind] ?? "policy";

/** "your family medical policy, Enhanced Care". */
export const nameOf = (p: Pick<PortalPolicy, "kind" | "planName">):
  string => `your ${bareName(p)}, ${p.planName}`;

/** A capital first letter, for a line that starts with a name. */
export const cap = (s: string): string =>
  `${s.charAt(0).toUpperCase()}${s.slice(1)}`;

/** The name, with the plate when two policies would read the same. */
export function nameIn(all: readonly PortalPolicy[], p: PortalPolicy):
  string {
  const same = all.filter((x) => nameOf(x) === nameOf(p)).length > 1;
  const plate = p.vehicles[0]?.plate;
  return same && plate !== undefined ? `${nameOf(p)} (${plate})`
    : nameOf(p);
}
