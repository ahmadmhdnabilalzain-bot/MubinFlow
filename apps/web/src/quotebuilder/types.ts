import { fils, formatAed, mulDiv, type Fils } from "@payroll/engine";
import { QuoteBuilderError } from "./errors";

/** The seven emirates, as stored keys. */
export const EMIRATES = [
  "abu_dhabi", "dubai", "sharjah", "ajman",
  "umm_al_quwain", "ras_al_khaimah", "fujairah",
] as const;
export type Emirate = (typeof EMIRATES)[number];

/** VAT on insurance premium and on the broker's fee: 5%. */
export const VAT_BP = 500n;
const BP = 10_000n;

/** Basis points of an amount, rounded half up to the fil. */
export function bp(amount: Fils, points: number): Fils {
  return mulDiv(amount, BigInt(points), BP, "HALF_UP");
}

/** 5% VAT on an amount, rounded half up to the fil. */
export function vatOf(amount: Fils): Fils {
  return mulDiv(amount, VAT_BP, BP, "HALF_UP");
}

export const ZERO: Fils = fils(0n);

/** Throws unless the amount is a whole number of fils, zero or more. */
export function needMoney(a: Fils, what: string): Fils {
  if (typeof a !== "bigint" || a < 0n) {
    throw new QuoteBuilderError("BAD_AMOUNT",
      `${what} must be zero or more, in whole fils`);
  }
  return a;
}

/** Sum of fils amounts. */
export function sumFils(xs: readonly Fils[]): Fils {
  return fils(xs.reduce((t, x) => t + x, 0n));
}

/** A whole number of per cent from basis points: 2000 -> "20%". */
export function pctText(points: number): string {
  const whole = points / 100;
  return Number.isInteger(whole) ? `${whole}%` : `${whole.toFixed(2)}%`;
}

/** "AED 1,250.00" (the engine's own formatter). */
export const aed = (a: Fils): string => formatAed(a);
