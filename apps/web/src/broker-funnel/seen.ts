import { cards } from "./price";
import type { Journey } from "./types";

/**
 * What a visitor's journey shows the desk before anything is bought:
 * the car they described and the cheapest price they were shown on the
 * tab they looked at (their own cover choice, else comprehensive).
 * Pure: the figures come from the same panel rating the visitor saw,
 * on the day the journey began.
 */
export interface Seen {
  /** "Toyota Corolla 2021", or "" before the car step. */
  car: string;
  cheapestFils: number | null;
  cheapestInsurer: string;
}

const REACHED = ["quotes", "pay", "done"];

export function seenOf(j: Journey): Seen {
  const car = [j.car.make, j.car.model, j.car.year]
    .filter((x) => x.trim() !== "").join(" ");
  if (!REACHED.includes(j.step)) {
    return { car, cheapestFils: null, cheapestInsurer: "" };
  }
  const top = cards(j.car, j.about, j.startedOn,
    j.choice?.cover ?? "comprehensive", {})[0];
  return top === undefined
    ? { car, cheapestFils: null, cheapestInsurer: "" }
    : { car, cheapestFils: Number(top.rated.total),
      cheapestInsurer: top.insurerName };
}
