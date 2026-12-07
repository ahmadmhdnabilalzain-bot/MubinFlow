import type { BodyType, CarForm, FunnelEmirate } from "./types";

/**
 * The simulated reading of the papers a visitor uploads. Nothing is
 * read from an image: each paper is a SAMPLE file that carries the
 * fictional record below, and the form is filled from it. "Demo:
 * documents are read from sample files." Every plate and chassis
 * number is invented.
 */
export interface SampleCar {
  id: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  body: BodyType;
  cylinders: number;
  plate: string;
  plateEmirate: FunnelEmirate;
  chassis: string;
  firstReg: string;
  testDate: string;
  /** What the dealer's sample quotation says, in whole dirhams. */
  dealerValue: number;
}

export const SAMPLE_CARS: readonly SampleCar[] = [
  { id: "s1", make: "Toyota", model: "Corolla", trim: "SE", year: 2021,
    body: "saloon", cylinders: 4, plate: "DX A 7012",
    plateEmirate: "dubai", chassis: "SMP9C2L3R4N5T6V70",
    firstReg: "2021-03-14", testDate: "2026-03-02", dealerValue: 79000 },
  { id: "s2", make: "Hyundai", model: "Tucson", trim: "SEL", year: 2023,
    body: "suv", cylinders: 4, plate: "AD B 3345",
    plateEmirate: "abu_dhabi", chassis: "SMP8H1T2U3C4S5N6A7",
    firstReg: "2023-06-20", testDate: "2026-06-11", dealerValue: 118000 },
  { id: "s3", make: "Lexus", model: "ES", trim: "350", year: 2022,
    body: "luxury", cylinders: 6, plate: "SJ C 5521",
    plateEmirate: "sharjah", chassis: "SMP7L2E3S4X5E6S7B8",
    firstReg: "2022-01-09", testDate: "2026-01-21", dealerValue: 205000 },
  { id: "s4", make: "Toyota", model: "Hilux", trim: "GL", year: 2020,
    body: "pickup", cylinders: 4, plate: "DX D 1938",
    plateEmirate: "dubai", chassis: "SMP6H1L2X3P4K5U6D",
    firstReg: "2020-09-05", testDate: "2026-09-02", dealerValue: 96000 },
];

/** Which sample the next upload reads: they take turns, so a tester
 * who starts again sees another car. */
export const sampleFor = (turn: number): SampleCar =>
  SAMPLE_CARS[Math.abs(turn) % SAMPLE_CARS.length] as SampleCar;

/** The fields a registration card (front and back) fills. */
export function fromCard(c: SampleCar): Partial<CarForm> {
  return { make: c.make, model: c.model, trim: c.trim,
    year: String(c.year), body: c.body, cylinders: String(c.cylinders),
    plate: c.plate, plateEmirate: c.plateEmirate, chassis: c.chassis,
    firstReg: c.firstReg };
}

/** A new car has no card: the dealer's quotation and the chassis
 * number give the car, and its value. */
export function fromDealer(c: SampleCar, year: number): Partial<CarForm> {
  return { make: c.make, model: c.model, trim: c.trim,
    year: String(year), body: c.body, cylinders: String(c.cylinders),
    chassis: c.chassis, value: String(c.dealerValue) };
}

/** The test certificate gives the date of the pass. */
export const fromTest = (c: SampleCar): Partial<CarForm> =>
  ({ testDate: c.testDate });

export const BLANK_CAR: CarForm = {
  mode: "registered", files: {}, make: "", model: "", trim: "",
  year: "", body: "saloon", cylinders: "4", plate: "",
  plateEmirate: "dubai", chassis: "", firstReg: "", testDate: "",
  dob: "", licenceCountry: "United Arab Emirates", licenceIssue: "",
  yearsNoClaim: "0", value: "", privateUse: true, agency: false,
  insuranceEnd: "" };
