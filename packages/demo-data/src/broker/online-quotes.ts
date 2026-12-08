/**
 * Unfinished online quotes, for the broker's "Online quotes" page: a
 * few visitors who began the public motor quote and stopped before they
 * paid. Fictional people and cars (Demo). Plain facts only: the staff
 * screen builds the journey row from them and reads the cheapest price
 * from the same Demo insurer panel the visitor saw, so the figure
 * always agrees with the quote builder. Dates are before the demo's
 * today (Tuesday 27 October 2026).
 */
export interface OnlineQuoteSeed {
  /** Row key (never a store id), in the order the visitors began. */
  id: string;
  name: string;
  mobile: string;
  email: string;
  emirate: "dubai" | "abu_dhabi" | "sharjah";
  startedOn: string;
  /** How far they got: details, car, quotes shown or the payment step. */
  step: "car" | "quotes" | "pay";
  make: string;
  model: string;
  year: number;
  body: "saloon" | "suv" | "pickup" | "van" | "luxury" | "sports";
  cylinders: number;
  /** Whole dirhams. */
  valueAed: number;
  /** Date of birth and years without a claim, for the rating. */
  dob: string;
  yearsNoClaim: number;
}

export const ONLINE_QUOTE_SEEDS: readonly OnlineQuoteSeed[] = [
  { id: "fj-seed-1", name: "Hamdan Demo Alshamsi", mobile: "+971 50 555 0141",
    email: "hamdan.demo@example.test", emirate: "dubai",
    startedOn: "2026-10-22", step: "quotes", make: "Toyota",
    model: "Camry", year: 2022, body: "saloon", cylinders: 4,
    valueAed: 84000, dob: "1988-04-12", yearsNoClaim: 3 },
  { id: "fj-seed-2", name: "Leena Demo Kareem", mobile: "+971 55 555 0152",
    email: "leena.demo@example.test", emirate: "abu_dhabi",
    startedOn: "2026-10-24", step: "pay", make: "Hyundai",
    model: "Tucson", year: 2023, body: "suv", cylinders: 4,
    valueAed: 118000, dob: "1991-09-03", yearsNoClaim: 2 },
  { id: "fj-seed-3", name: "Rashed Demo Mazrouei", mobile: "+971 52 555 0163",
    email: "rashed.demo@example.test", emirate: "sharjah",
    startedOn: "2026-10-25", step: "quotes", make: "Nissan",
    model: "Patrol", year: 2020, body: "suv", cylinders: 6,
    valueAed: 142000, dob: "1983-01-27", yearsNoClaim: 5 },
  { id: "fj-seed-4", name: "Noura Demo Hashimi", mobile: "+971 54 555 0174",
    email: "noura.demo@example.test", emirate: "dubai",
    startedOn: "2026-10-26", step: "car", make: "Kia", model: "Sportage",
    year: 2021, body: "suv", cylinders: 4, valueAed: 72000,
    dob: "1995-06-18", yearsNoClaim: 1 },
];
