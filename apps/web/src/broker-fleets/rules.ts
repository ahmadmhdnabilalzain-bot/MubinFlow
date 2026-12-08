import { fils, mulDiv, type Fils } from "@payroll/engine";
import { IN_FORCE, type BrokerBook, type Household } from
  "../demo/data/adapter";
import { discountText, W } from "./words";

/**
 * Fleets for the broker edition (W8): a company's vehicles, or the
 * vehicles of one family household, grouped together so that the
 * broker sees them as one risk. Pure: no React, no state. Every figure
 * is worked out from the broker book (F0b) in whole fils.
 *
 * The multi-car discount is a plain rule, shown on the group. It is the
 * discount a renewal of the group would ask for; it is not yet in any
 * policy's premium, and nothing here says an insurer has agreed it.
 */

/** One band of the multi-car rule: `to` null means no upper limit. */
export interface MultiCarBand {
  from: number;
  to: number | null;
  /** Discount in basis points of the group's motor premium. */
  bps: bigint;
}

export const MULTI_CAR_BANDS: readonly MultiCarBand[] = [
  { from: 2, to: 2, bps: 500n },
  { from: 3, to: 4, bps: 800n },
  { from: 5, to: null, bps: 1000n },
];

/** Fewer vehicles than this is not a fleet (a single car is a client). */
export const MULTI_CAR_MIN = 2;

/** The discount in basis points for a group of `count` vehicles. */
export function multiCarBps(count: number): bigint {
  const band = MULTI_CAR_BANDS.find((b) => count >= b.from &&
    (b.to === null || count <= b.to));
  return band?.bps ?? 0n;
}

/** Plain words for a band, shown beside the group. */
export function multiCarWords(count: number): string {
  const bps = multiCarBps(count);
  return bps === 0n ? W.none
    : discountText(`${Number(bps) / 100}%`);
}

export type FleetKind = "company" | "family";

/** One group: its vehicles, its live motor policies and its figures. */
export interface FleetGroup {
  /** "company:<client id>" or "family:<household id>". */
  key: string;
  kind: FleetKind;
  name: string;
  vehicleIds: readonly string[];
  policyIds: readonly string[];
  /** Live motor premium (net of VAT) of the group's policies. */
  motorPremiumFils: Fils;
  discountBps: bigint;
  discountFils: Fils;
}

interface Draft {
  key: string;
  kind: FleetKind;
  name: string;
  vehicleIds: string[];
}

/** A vehicle's group, or null when its owner is one person alone. */
function groupOf(book: BrokerBook, ownerId: string,
  households: ReadonlyMap<string, Household>)
  : { key: string; kind: FleetKind; name: string } | null {
  const owner = book.clients.find((c) => c.id === ownerId);
  if (owner === undefined) return null;
  if (owner.kind === "company") {
    return { key: `company:${owner.id}`, kind: "company",
      name: owner.name };
  }
  const home = owner.householdId === undefined ? undefined
    : households.get(owner.householdId);
  return home === undefined ? null
    : { key: `family:${home.id}`, kind: "family", name: home.name };
}

/**
 * The fleets of the book: every company and every household that holds
 * at least MULTI_CAR_MIN vehicles, sorted by name then key.
 */
export function buildFleetGroups(book: BrokerBook): FleetGroup[] {
  const households = new Map(book.households.map((h) => [h.id, h]));
  const drafts = new Map<string, Draft>();
  for (const v of book.vehicles) {
    const g = groupOf(book, v.ownerId, households);
    if (g === null) continue;
    const d = drafts.get(g.key) ?? { ...g, vehicleIds: [] };
    d.vehicleIds.push(v.id);
    drafts.set(g.key, d);
  }
  const out: FleetGroup[] = [];
  for (const d of drafts.values()) {
    if (d.vehicleIds.length < MULTI_CAR_MIN) continue;
    out.push(figures(book, d));
  }
  return out.sort((a, b) => a.name < b.name ? -1
    : a.name > b.name ? 1 : a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}

/** The live policies that cover the group's vehicles, and the money. */
function figures(book: BrokerBook, d: Draft): FleetGroup {
  const mine = new Set(d.vehicleIds);
  const policies = book.policies.filter((p) => IN_FORCE.includes(p.status) &&
    p.kind.startsWith("motor_") && p.vehicleIds.some((id) => mine.has(id)));
  const motor = policies.reduce((sum, p) => sum + p.premiumFils, 0n);
  const motorPremiumFils = fils(motor);
  const discountBps = multiCarBps(d.vehicleIds.length);
  const discountFils = mulDiv(motorPremiumFils, discountBps, 10000n,
    "HALF_UP");
  return { key: d.key, kind: d.kind, name: d.name,
    vehicleIds: d.vehicleIds, policyIds: policies.map((p) => p.id),
    motorPremiumFils, discountBps, discountFils };
}

/** One group by its key, or null when no fleet has that key. */
export function fleetByKey(book: BrokerBook, key: string)
  : FleetGroup | null {
  return buildFleetGroups(book).find((g) => g.key === key) ?? null;
}

/** The client a fleet belongs to: the company, or the head of the
 * household (broker-book, OB2). Null when the key names no fleet. */
export function fleetClientId(book: BrokerBook, key: string): string | null {
  const g = fleetByKey(book, key);
  if (g === null) return null;
  const [kind = "", id = ""] = g.key.split(":");
  if (kind === "company") return id;
  return book.households.find((h) => h.id === id)?.headId ?? null;
}

/** Plain words for the whole rule, shown under the fleet figure:
 * "2 vehicles: 5% off. 3 or 4 vehicles: 8% off. 5 or more: 10% off." */
export function discountRuleWords(): string {
  const part = (b: MultiCarBand): string => {
    const who = b.to === null ? `${b.from} or more vehicles`
      : b.to === b.from ? `${b.from} vehicles`
        : `${b.from} to ${b.to} vehicles`;
    return `${who}: ${Number(b.bps) / 100}% off`;
  };
  return `${MULTI_CAR_BANDS.map(part).join(". ")}.`;
}

/** A registration whose end day is before the demo's today. */
export const registrationExpired = (expiry: string, today: string):
  boolean => expiry < today;
