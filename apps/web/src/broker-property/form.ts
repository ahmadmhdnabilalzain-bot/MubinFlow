import { fils, type Fils } from "@payroll/engine";
import type { BrokerReading } from "../broker-docread/types";
import { DEFAULT_COVERS } from "./panel";
import {
  BUILDINGS, CONSTRUCTIONS, EMIRATES, type Activity, type BuildingType,
  type Construction, type CivilDefence, type CoverCode, type Limits,
  type Location, type PropertyEmirate, type PropertyLine, type PropertyRisk,
  type Sums, SUM_KEYS,
} from "./types";

/**
 * The property request form, as the visitor fills it: text in boxes, in
 * whole dirhams. `riskOf` turns it into the risk the panel is rated on;
 * `problems` lists everything missing at once. Pure.
 */
export interface LocationForm {
  id: string;
  label: string;
  emirate: PropertyEmirate;
  area: string;
  building: BuildingType;
  construction: Construction;
  sprinklers: boolean;
  alarms: boolean;
  civilDefence: CivilDefence;
  building$: string; contents$: string; fitOut$: string; stock$: string;
  machinery$: string;
}

export interface PropertyForm {
  line: PropertyLine;
  activity: Activity;
  detail: string;
  locations: LocationForm[];
  covers: CoverCode[];
  grossProfit: string;
  months: number;
  money: string;
  fidelity: string;
  liability: string;
  transit: string;
  claims3y: number;
  claimsAed: string;
}

export const ACTIVITIES_OF: Readonly<Record<PropertyLine,
  readonly Activity[]>> = {
  office: ["office", "retail"],
  factory: ["warehouse", "light-factory", "heavy-factory"],
};

export const BUILDINGS_OF: Readonly<Record<PropertyLine,
  readonly BuildingType[]>> = {
  office: ["office-floor", "shop-unit", "mixed-use"],
  factory: ["warehouse", "factory-shed", "mixed-use"],
};

export function emptyLocation(n: number, line: PropertyLine)
  : LocationForm {
  return { id: `loc-new-${String(n)}`, label: "", emirate: "Dubai",
    area: "", building: BUILDINGS_OF[line][0]!,
    construction: "concrete", sprinklers: false, alarms: false,
    civilDefence: "valid", building$: "", contents$: "", fitOut$: "",
    stock$: "", machinery$: "" };
}

export function emptyForm(line: PropertyLine): PropertyForm {
  return { line, activity: ACTIVITIES_OF[line][0]!, detail: "",
    locations: [emptyLocation(1, line)],
    covers: [...DEFAULT_COVERS[line]], grossProfit: "", months: 12,
    money: "", fidelity: "", liability: "", transit: "", claims3y: 0,
    claimsAed: "" };
}

/** Whole dirhams in a box to fils; null for text that is not a number. */
export function aedToFils(text: string): Fils | null {
  const t = text.replace(/[,\s]|AED/gi, "");
  if (t === "") return fils(0n);
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(t)) return null;
  const [w, f = ""] = t.split(".");
  return fils(BigInt(w!) * 100n + BigInt(f.padEnd(2, "0")));
}

const sumsOf = (l: LocationForm): Sums => {
  const out = {} as Record<(typeof SUM_KEYS)[number], Fils>;
  for (const k of SUM_KEYS) out[k] = aedToFils(l[`${k}$`]) ?? fils(0n);
  return out;
};

export const locationOf = (l: LocationForm, n: number): Location => ({
  id: l.id, label: l.label.trim() === "" ? `Location ${String(n + 1)}`
    : l.label.trim(), emirate: l.emirate, area: l.area.trim(),
  building: l.building, construction: l.construction,
  protection: { sprinklers: l.sprinklers, alarms: l.alarms,
    civilDefence: l.civilDefence }, sums: sumsOf(l) });

export function riskOf(f: PropertyForm): PropertyRisk {
  const m = (t: string): Fils => aedToFils(t) ?? fils(0n);
  const limits: Limits = { grossProfit: m(f.grossProfit),
    indemnityMonths: f.months, money: m(f.money),
    fidelity: m(f.fidelity), liability: m(f.liability),
    transit: m(f.transit) };
  return { line: f.line, activity: f.activity, detail: f.detail.trim(),
    locations: f.locations.map(locationOf), covers: f.covers, limits,
    claims3y: f.claims3y, claimsFils: m(f.claimsAed) };
}

const total = (l: LocationForm): bigint =>
  SUM_KEYS.reduce((t, k) => t + (aedToFils(l[`${k}$`]) ?? 0n), 0n);

/** Everything missing or wrong, in the order the form shows it. */
export function problems(f: PropertyForm): string[] {
  const out: string[] = [];
  if (f.detail.trim() === "") out.push(f.line === "factory"
    ? "what the business makes, stores or sells" : "what the business does");
  f.locations.forEach((l, i) => {
    const n = l.label.trim() === "" ? `location ${String(i + 1)}`
      : l.label.trim();
    if (l.area.trim() === "") out.push(`the area of ${n}`);
    for (const k of SUM_KEYS) if (aedToFils(l[`${k}$`]) === null) {
      out.push(`a valid ${k.replace("fitOut", "fit-out")} sum for ${n}`);
    }
  });
  if (f.locations.every((l) => total(l) === 0n)) {
    out.push("at least one sum insured");
  }
  if (f.covers.length === 0) out.push("at least one cover");
  const need: [CoverCode, string, string][] = [
    ["bi", f.grossProfit, "the gross profit for business interruption"],
    ["money", f.money, "the money limit"],
    ["fidelity", f.fidelity, "the fidelity guarantee limit"],
    ["liability", f.liability, "the public liability limit"],
    ["transit", f.transit, "the goods in transit limit"]];
  for (const [c, v, w] of need) {
    if (f.covers.includes(c) && (aedToFils(v) ?? 0n) === 0n) out.push(w);
  }
  if (f.covers.includes("mb") && f.locations.every((l) =>
    (aedToFils(l.machinery$) ?? 0n) === 0n)) out.push("the machinery sum " +
    "for machinery breakdown");
  return out;
}

const col = (header: readonly string[], names: readonly string[])
  : number => header.findIndex((h) => names.includes(h.trim()
  .toLowerCase()));

const oneOf = <T extends string>(list: readonly T[], v: string, d: T): T =>
  list.find((x) => x === v.trim().toLowerCase()) ?? d;

/** Locations from a schedule the reader took (location, emirate,
 * building_type, construction, building_aed ... machinery_aed). */
export function locationsFromSchedule(r: BrokerReading,
  line: PropertyLine): LocationForm[] {
  const t = r.table;
  if (t === undefined) return [];
  const at = (names: string[]) => col(t.header, names);
  const c = { loc: at(["location", "site", "premises", "address"]),
    em: at(["emirate"]), bt: at(["building_type"]),
    co: at(["construction"]), b: at(["building_aed"]),
    c: at(["contents_aed"]), s: at(["stock_aed"]),
    m: at(["machinery_aed"]) };
  const cell = (row: readonly string[], i: number): string =>
    i < 0 ? "" : (row[i] ?? "").trim();
  return t.rows.map((row, n): LocationForm => {
    const em = cell(row, c.em);
    return { ...emptyLocation(n + 1, line), label: cell(row, c.loc),
      emirate: EMIRATES.find((e) => e === em) ?? "Dubai",
      area: cell(row, c.loc),
      building: oneOf(BUILDINGS, cell(row, c.bt),
        BUILDINGS_OF[line][0]!),
      construction: oneOf(CONSTRUCTIONS, cell(row, c.co), "concrete"),
      building$: cell(row, c.b), contents$: cell(row, c.c),
      stock$: cell(row, c.s), machinery$: cell(row, c.m) };
  });
}
