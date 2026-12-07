import { content } from "./workforce";
import {
  type Alumnus,
  type Decision,
  type ExitRecord,
  type RegulatedClass,
} from "./intel-people";
import {
  ALUMNI_SEED,
  DECISIONS_SEED,
  INTEL_ACCESS_SYSTEMS,
  PULSE_GROUP_OF_DEPT,
  PULSE_SEED,
  REGULATED,
  SEEDED_ENDINGS,
  SURVEY_GROUP_OF_DEPT,
  SURVEY_SEED,
  WIKI_SEED,
  type WikiSeed,
} from "./intel-people-seed";
import { BUSINESS_TRIPS, type BusinessTrip } from "./intel-pay-travel";
import { LAW_SOURCES, type LawSource } from "./intel-governance-law";

/**
 * Broker edition (DB6): the intelligence seeds in the active
 * workforce's words. The shipped tables (intel-people-seed.ts,
 * intel-pay-travel.ts, intel-governance-law.ts) are the bank's and are
 * not edited; each accessor here returns the shipped table itself
 * unless the active workforce registered an overlay for it
 * (broker-content/intel.ts). So the bank, insurer and construction
 * companies read exactly what they read before.
 *
 * Call these where the text is shown or the state is built, never at
 * module load: the workforce is chosen after the modules load. This
 * file is imported by its own path (`@payroll/demo-data/intel-broker`),
 * not through the frozen barrel.
 */

type Overlay<T> = Readonly<Record<string, Partial<T>>>;

/** `rows` with the overlay's fields laid over the row of the same id. */
function overlaid<T extends { id: string }>(rows: readonly T[],
  over: Overlay<T> | undefined): readonly T[] {
  return over === undefined ? rows
    : rows.map((r) => (over[r.id] === undefined ? r
      : { ...r, ...over[r.id] }));
}

/** The decision log in the active workforce's words. */
export const decisionsSeed = (): readonly Decision[] =>
  overlaid(DECISIONS_SEED, content<Overlay<Decision> | undefined>(
    "intel.decisionText", undefined));

/** Alumni with the last job as the active workforce names it. */
export function alumniSeed(): readonly Alumnus[] {
  const jobs = content<Readonly<Record<string, string>> | undefined>(
    "intel.alumniJob", undefined);
  return jobs === undefined ? ALUMNI_SEED
    : ALUMNI_SEED.map((a) => (jobs[a.id] === undefined ? a
      : { ...a, lastJobText: jobs[a.id]! }));
}

/** Handover notes in the active workforce's words. */
export const wikiSeed = (): readonly WikiSeed[] =>
  overlaid(WIKI_SEED, content<Overlay<WikiSeed> | undefined>(
    "intel.wikiText", undefined));

/** The systems IT closes when someone leaves. */
export const intelAccessSystems = (): readonly string[] =>
  content("intel.accessSystems", INTEL_ACCESS_SYSTEMS);

/** Who is flagged as regulated (none for a broker). */
export const regulatedSeed = (): Readonly<Record<string, RegulatedClass>> =>
  content("intel.regulated", REGULATED);

/** The seeded ending; its regulated class follows `regulatedSeed`. */
export function endingsSeed(): readonly ExitRecord[] {
  const flags = regulatedSeed();
  return flags === REGULATED ? SEEDED_ENDINGS
    : SEEDED_ENDINGS.map((e) => ({ ...e,
      regulated: flags[e.employeeId] ?? "none" }));
}

const groupNames = (): Readonly<Record<string, string>> | null =>
  content<Readonly<Record<string, string>> | null>("intel.groupNames",
    null);

/** Anonymous survey answers, grouped by the active workforce's names. */
export function surveySeed(): readonly { group: string;
  value: string }[] {
  const g = groupNames();
  return g === null ? SURVEY_SEED : SURVEY_SEED.map((r) => ({ ...r,
    group: g[r.group] ?? r.group }));
}

/** Pulse answers, grouped by the active workforce's names. */
export function pulseSeed(): readonly { week: string; group: string;
  value: number }[] {
  const g = groupNames();
  return g === null ? PULSE_SEED : PULSE_SEED.map((r) => ({ ...r,
    group: g[r.group] ?? r.group }));
}

const renamed = (m: Readonly<Record<string, string>>):
  Readonly<Record<string, string>> => {
  const g = groupNames();
  return g === null ? m : Object.fromEntries(Object.entries(m).map(
    ([k, v]) => [k, g[v] ?? v]));
};

/** The pulse group of a department, in the active workforce's names. */
export const pulseGroupOfDept = (): Readonly<Record<string, string>> =>
  renamed(PULSE_GROUP_OF_DEPT);

/** The survey group of a department, in the active workforce's names. */
export const surveyGroupOfDept = (): Readonly<Record<string, string>> =>
  renamed(SURVEY_GROUP_OF_DEPT);

/** The business trips in the active workforce's words. */
export function businessTrips(): readonly BusinessTrip[] {
  const purpose = content<Readonly<Record<string, string>> | undefined>(
    "intel.tripPurpose", undefined);
  return purpose === undefined ? BUSINESS_TRIPS
    : BUSINESS_TRIPS.map((t) => (purpose[t.id] === undefined ? t
      : { ...t, purpose: purpose[t.id]! }));
}

/**
 * The law-watch sources: a broker drops the bank rulebook and adds its
 * own entry, which names no authority and holds no address (a person
 * enters it).
 */
export function lawSources(): readonly LawSource[] {
  const o = content<{ drop: readonly string[]; add: readonly LawSource[] }
    | undefined>("intel.lawSourceOverlay", undefined);
  return o === undefined ? LAW_SOURCES
    : [...LAW_SOURCES.filter((x) => !o.drop.includes(x.id)), ...o.add];
}
