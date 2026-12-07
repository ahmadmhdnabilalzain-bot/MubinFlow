import { fils } from "@payroll/engine";
import {
  rateMotor, type AddOnCode, type MotorInsurerTable, type MotorRated,
  type MotorRisk,
} from "../quotebuilder";
import { classOf } from "../broker-quotes/adapter";
import { panel } from "../broker-quotes/panel";
import type { AboutForm, CarForm, CoverKind } from "./types";
import { yearsBetween } from "./validate";

/**
 * The instant quotes: the visitor's answers become a motor risk, and
 * the Demo insurer panel rates it with the quotation builder's own
 * rating (the same one the staff builder uses). "Demo: quotes come
 * from the sample insurer panel." Pure: the day is passed in.
 */
export const COVERS: readonly CoverKind[] = ["comprehensive",
  "third_party"];

/** Third party is a flat price per body type; the engine size moves it:
 * a bigger engine costs more, a small one a little less. Demo scale. */
export function cylinderBp(cylinders: number): number {
  if (cylinders <= 3) return 9000;
  if (cylinders <= 4) return 10000;
  if (cylinders <= 6) return 12500;
  return 15000;
}

export function riskOf(car: CarForm, about: AboutForm, today: string,
  cover: CoverKind): MotorRisk {
  const born = yearsBetween(car.dob, today);
  return { line: "motor", vehicleClass: classOf(car.body),
    valueFils: fils(BigInt(Math.round(Number(car.value))) * 100n),
    year: Number(car.year), use: car.privateUse ? "private" : "business",
    driverAge: born, yearsNoClaim: Number(car.yearsNoClaim), cover,
    emirate: car.mode === "new" ? about.emirate : car.plateEmirate };
}

function tableFor(t: MotorInsurerTable, cylinders: number):
  MotorInsurerTable {
  const bp = BigInt(cylinderBp(cylinders));
  const tp: MotorInsurerTable["thirdPartyPrices"] = {};
  for (const [k, v] of Object.entries(t.thirdPartyPrices)) {
    tp[k as keyof typeof tp] = fils((v as bigint) * bp / 10_000n);
  }
  return { ...t, thirdPartyPrices: tp };
}

/** The optional add-ons the visitor ticked, for one card. */
export type Ticks = Readonly<Record<string, readonly string[]>>;
export const tickKey = (cover: CoverKind, insurerId: string): string =>
  `${cover}:${insurerId}`;

export type Badge = "lowest" | "most-covers";

export interface Card {
  insurerId: string;
  insurerName: string;
  cover: CoverKind;
  rated: MotorRated;
  /** Add-ons the insurer includes in the price. */
  included: readonly AddOnCode[];
  badges: readonly Badge[];
}

/** One card per insurer that rates the risk, cheapest first. */
export function cards(car: CarForm, about: AboutForm, today: string,
  cover: CoverKind, ticks: Ticks): Card[] {
  const risk = riskOf(car, about, today, cover);
  const asOfYear = Number(today.slice(0, 4));
  const out: Card[] = [];
  for (const t of panel().motor) {
    const r = rateMotor(risk, tableFor(t, Number(car.cylinders)), {
      asOfYear, addOns: ticksOf(ticks, cover, t, car) });
    if (!r.eligible) continue;
    out.push({ insurerId: t.insurerId, insurerName: t.insurerName, cover,
      rated: r, included: r.addOns.filter((a) => a.status === "included")
        .map((a) => a.code), badges: [] });
  }
  out.sort((a, b) => Number(a.rated.total - b.rated.total) ||
    a.insurerId.localeCompare(b.insurerId));
  return withBadges(out);
}

/** What is ticked for a card: the visitor's ticks, else (until they
 * touch it) agency repair when it was asked for and is on offer. */
function ticksOf(ticks: Ticks, cover: CoverKind, t: MotorInsurerTable,
  car: CarForm): AddOnCode[] {
  const own = ticks[tickKey(cover, t.insurerId)];
  if (own !== undefined) return own as AddOnCode[];
  const a = t.addOns.agency_repair;
  return cover === "comprehensive" && car.agency && a.kind === "optional"
    ? ["agency_repair"] : [];
}

/** Badges only from the cards' own figures: a lowest price needs one
 * card strictly cheaper than the rest; most covers one with strictly
 * more included add-ons. */
export function withBadges(list: Card[]): Card[] {
  const low = list[0];
  const second = list[1];
  const lowest = low !== undefined && (second === undefined ||
    second.rated.total > low.rated.total) ? low : undefined;
  const most = Math.max(0, ...list.map((c) => c.included.length));
  const top = list.filter((c) => c.included.length === most);
  const many = most > 0 && top.length === 1 ? top[0] : undefined;
  return list.map((c) => ({ ...c, badges: [
    ...(c === lowest && list.length > 1 ? ["lowest" as const] : []),
    ...(c === many && list.length > 1 ? ["most-covers" as const] : [])] }));
}

/** The figures of a chosen card, as whole-fils numbers. */
export function figuresOf(c: Card): { net: number; vat: number;
  total: number } {
  return { net: Number(c.rated.subtotal), vat: Number(c.rated.vat),
    total: Number(c.rated.total) };
}
