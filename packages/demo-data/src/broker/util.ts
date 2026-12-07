import { fils, mulDiv, type Fils } from "@payroll/engine";
import type { Rng } from "../rng";
import { BROKER_VAT_BPS } from "./types";

/** 5% VAT on a net amount, in fils (engine mulDiv, half up). */
export const vatOf = (net: Fils): Fils =>
  mulDiv(net, BROKER_VAT_BPS, 10000n, "HALF_UP");

/** Whole dirhams to fils. */
export const aed = (dirhams: number): Fils => fils(BigInt(dirhams) * 100n);

/** `amount` x `bps` / 10000, half up. */
export const bpsOf = (amount: Fils, bps: bigint): Fils =>
  mulDiv(amount, bps, 10000n, "HALF_UP");

export const pad = (n: number, w: number): string =>
  String(n).padStart(w, "0");

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[rng.int(0, items.length - 1)]!;
}

/** Pick by weight (weights are whole numbers). */
export function pickWeighted<T>(
  rng: Rng, items: readonly (readonly [T, number])[],
): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rng.int(1, total);
  for (const [item, w] of items) {
    r -= w;
    if (r <= 0) return item;
  }
  return items[items.length - 1]![0];
}

export const sum = (xs: readonly Fils[]): Fils =>
  fils(xs.reduce((s, x) => s + x, 0n));

/** Distinct seeds per block, so one block never shifts another. */
export const SEED = {
  clients: 5101, vehicles: 5102, policies: 5103, members: 5104,
  pipeline: 5105, claims: 5106, premiums: 5107, commissions: 5108,
  messages: 5109, documents: 5110, endorsements: 5111,
} as const;

/** "AED 12,345" for display strings in the data (whole dirhams). */
export function aedText(f: Fils): string {
  const d = Number(f / 100n);
  return `AED ${String(d).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}
