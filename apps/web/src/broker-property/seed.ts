import { fils } from "@payroll/engine";
import { vatOf } from "../quotebuilder/types";
import { PLAN_NAME, policyId, type PropertyPolicy } from "./policy";
import { PROPERTY_INSURERS } from "./panel";
import { ratePropertyRisk } from "./rating";
import type {
  CoverCode, Limits, Location, PropertyEmirate, PropertyLine,
  PropertyRisk, Sums,
} from "./types";

/**
 * The commercial property policies the demo opens with, for existing
 * company clients (all fictional). They are rated by the same table as
 * a new quotation, so every figure can be explained. They are kept
 * apart from the broker data set: they add no invoice, no statement and
 * no commission line to the books the pinned figures come from.
 */
const aed = (n: number) => fils(BigInt(n) * 100n);
const none = (): Sums => ({ building: aed(0), contents: aed(0),
  fitOut: aed(0), stock: aed(0), machinery: aed(0) });
const NO_LIMITS: Limits = { grossProfit: aed(0), indemnityMonths: 12,
  money: aed(0), fidelity: aed(0), liability: aed(0), transit: aed(0) };

const loc = (id: string, label: string, emirate: PropertyEmirate,
  area: string, building: Location["building"],
  construction: Location["construction"], p: Location["protection"],
  sums: Partial<Sums>): Location => ({ id, label, emirate, area, building,
  construction, protection: p, sums: { ...none(), ...sums } });

interface Seed { n: number; clientId: string; clientName: string;
  line: PropertyLine; activity: PropertyRisk["activity"]; detail: string;
  insurerId: string; start: string; locations: Location[];
  covers: CoverCode[]; limits?: Partial<Limits>; claims3y: number;
  producer: string; handler: string }

const SEEDS: readonly Seed[] = [
  { n: 1, clientId: "cli-001", clientName: "Harbour Demo Logistics LLC",
    line: "factory", activity: "warehouse",
    detail: "General cargo and e-commerce storage",
    insurerId: "ins-najma", start: "2025-12-05",
    locations: [loc("loc-001-a", "Warehouse A", "Dubai",
      "Dubai Investments Park", "warehouse", "steel-panel",
      { sprinklers: true, alarms: true, civilDefence: "valid" },
      { contents: aed(600_000), stock: aed(8_500_000),
        machinery: aed(450_000) })],
    covers: ["par", "bi", "transit"], claims3y: 0,
    limits: { grossProfit: aed(2_400_000), transit: aed(1_500_000) },
    producer: "PR-02", handler: "AH-01" },
  { n: 2, clientId: "cli-002",
    clientName: "Dunes Demo Facilities Services LLC", line: "office",
    activity: "office", detail: "Facilities management head office",
    insurerId: "ins-wahat", start: "2026-03-15",
    locations: [loc("loc-002-a", "Head office, 6th floor", "Abu Dhabi",
      "Khalidiyah", "office-floor", "concrete",
      { sprinklers: true, alarms: true, civilDefence: "valid" },
      { contents: aed(420_000), fitOut: aed(750_000) })],
    covers: ["par", "bi", "liability"], claims3y: 0,
    limits: { grossProfit: aed(1_800_000), liability: aed(2_000_000) },
    producer: "PR-02", handler: "AH-02" },
  { n: 3, clientId: "cli-007", clientName: "Olive Demo Trading Co",
    line: "factory", activity: "warehouse",
    detail: "Dry goods wholesale warehouse",
    insurerId: "ins-sadaf", start: "2026-02-21",
    locations: [loc("loc-007-a", "Warehouse 12", "Sharjah",
      "Industrial Area 12", "warehouse", "mixed",
      { sprinklers: false, alarms: true, civilDefence: "valid" },
      { contents: aed(250_000), stock: aed(5_200_000) })],
    covers: ["par", "bi"], claims3y: 1,
    limits: { grossProfit: aed(1_200_000) },
    producer: "PR-02", handler: "AH-02" },
  { n: 4, clientId: "cli-010", clientName: "Mosaic Demo Printing Press",
    line: "factory", activity: "light-factory",
    detail: "Commercial printing and packaging",
    insurerId: "ins-sadaf", start: "2025-11-13",
    locations: [loc("loc-010-a", "Press hall", "Sharjah",
      "Industrial Area 4", "factory-shed", "steel-panel",
      { sprinklers: true, alarms: true, civilDefence: "valid" },
      { contents: aed(300_000), stock: aed(650_000),
        machinery: aed(3_800_000) })],
    covers: ["par", "mb", "bi"], claims3y: 1,
    limits: { grossProfit: aed(3_000_000) },
    producer: "PR-01", handler: "AH-02" },
  { n: 5, clientId: "cli-003", clientName: "Pearl Demo Interiors FZ-LLC",
    line: "office", activity: "office",
    detail: "Interior design studio and showroom",
    insurerId: "ins-ofuq", start: "2026-07-01",
    locations: [loc("loc-003-a", "Studio and showroom", "Dubai",
      "Business Bay", "office-floor", "concrete",
      { sprinklers: true, alarms: true, civilDefence: "valid" },
      { contents: aed(380_000), fitOut: aed(900_000) })],
    covers: ["par", "bi", "money", "fidelity", "liability"],
    claims3y: 0, limits: { grossProfit: aed(1_500_000),
      money: aed(50_000), fidelity: aed(250_000),
      liability: aed(1_000_000) },
    producer: "PR-01", handler: "AH-01" },
];

function seedPolicy(s: Seed): PropertyPolicy {
  const risk: PropertyRisk = { line: s.line, activity: s.activity,
    detail: s.detail, locations: s.locations, covers: s.covers,
    limits: { ...NO_LIMITS, ...s.limits }, claims3y: s.claims3y,
    claimsFils: aed(0) };
  const insurer = PROPERTY_INSURERS.find((i) => i.id === s.insurerId)!;
  const o = ratePropertyRisk(risk, insurer);
  if (!o.eligible) throw new Error(`Seed ${String(s.n)} is not eligible`);
  const vat = vatOf(o.netFils);
  const [y, m, d] = s.start.split("-").map(Number) as [number, number,
    number];
  const end = new Date(Date.UTC(y + 1, m - 1, d - 1)).toISOString()
    .slice(0, 10);
  return { id: policyId(s.n), policyNo: `PN-PRP-2025-${String(s.n)
    .padStart(4, "0")}`, clientId: s.clientId, clientName: s.clientName,
  line: s.line, insurerId: s.insurerId, insurerName: insurer.name,
  activity: s.activity, detail: s.detail, start: s.start, end,
  locations: s.locations, covers: s.covers, limits: risk.limits,
  lines: o.lines, netFils: o.netFils, vatFils: vat,
  totalFils: fils(o.netFils + vat), deductibles: o.deductibles,
  subLimits: o.subLimits, exclusions: o.exclusions,
  producer: s.producer, handler: s.handler, quoteId: null,
  issuedOn: s.start, surveyRequired: false, seeded: true };
}

/** The seeded policies (rated afresh on each call: five small sums). */
export const seededPolicies = (): readonly PropertyPolicy[] =>
  SEEDS.map(seedPolicy);

/** The first number a policy made in the demo may take. */
export const FIRST_NEW_POLICY = SEEDS.length + 1;
export { PLAN_NAME };
