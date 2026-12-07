import type { BodyType } from "./types";
import type { ValueRange } from "./validate";

/**
 * A suggested market value for a car and the range a visitor may set
 * (pure). The new price is a plain figure per body type and the car
 * loses a share of it each year; the range is 15% either side, which
 * is how far an agreed value normally moves. SAMPLE figures, for the
 * Demo's panel; they are never a valuation.
 */
const NEW_AED: Readonly<Record<BodyType, number>> = {
  saloon: 100_000, suv: 185_000, pickup: 122_000, van: 105_000,
  luxury: 380_000, sports: 340_000,
};

/** Share of the new price left at each age in years (0, 1, 2, ...). */
const LEFT_BP: readonly number[] = [10000, 8600, 7800, 7100, 6500, 5900,
  5400, 4900, 4500, 4100, 3800, 3500, 3200, 3000, 2800, 2600, 2400, 2200,
  2000, 1800, 1700];

const round500 = (n: number): number => Math.round(n / 500) * 500;

export function valueRange(body: BodyType, year: number, today: string):
  ValueRange {
  const age = Math.max(0, Number(today.slice(0, 4)) - year);
  const bp = LEFT_BP[Math.min(age, LEFT_BP.length - 1)] as number;
  const suggested = round500(NEW_AED[body] * bp / 10_000);
  return { suggested, min: round500(suggested * 0.85),
    max: round500(suggested * 1.15) };
}
