/**
 * The motor journey's form (broker edition, PF1). Every field is plain
 * text so a half-filled form keeps through a reload; the checks are in
 * validate.ts and the numbers worked out from it are in price.ts.
 */
export type FunnelEmirate = "dubai" | "abu_dhabi" | "sharjah";
export const FUNNEL_EMIRATES: readonly FunnelEmirate[] =
  ["dubai", "abu_dhabi", "sharjah"];

export type BodyType =
  "saloon" | "suv" | "pickup" | "van" | "luxury" | "sports";
export const BODY_TYPES: readonly BodyType[] =
  ["saloon", "suv", "pickup", "van", "luxury", "sports"];

export type JourneyStep = "about" | "car" | "quotes" | "pay" | "done";
export const STEPS: readonly JourneyStep[] =
  ["about", "car", "quotes", "pay", "done"];

export type JourneyStatus = "open" | "saved" | "paid";
export type CoverKind = "comprehensive" | "third_party";
export type PayMethod = "card" | "link";

export interface AboutForm {
  name: string;
  mobile: string;
  email: string;
  emirate: FunnelEmirate;
}

/** The papers a visitor can add (each one is a SAMPLE file here). */
export type DocKey =
  "cardFront" | "cardBack" | "test" | "noClaims" | "dealer";

export interface CarForm {
  mode: "registered" | "new";
  files: Readonly<Partial<Record<DocKey, boolean>>>;
  make: string;
  model: string;
  trim: string;
  year: string;
  body: BodyType;
  cylinders: string;
  plate: string;
  plateEmirate: FunnelEmirate;
  chassis: string;
  firstReg: string;
  testDate: string;
  dob: string;
  licenceCountry: string;
  licenceIssue: string;
  yearsNoClaim: string;
  /** Whole dirhams as typed. */
  value: string;
  privateUse: boolean;
  agency: boolean;
  /** Empty when the car has no cover now (a new car, or lapsed). */
  insuranceEnd: string;
}

export interface Choice {
  insurerId: string;
  cover: CoverKind;
}

/** Everything the visitor chose and paid, with the figures at the time
 * of the choice (whole fils), so the policy keeps what was shown. */
export interface Journey {
  id: string;
  /** The link it came from: a line word or a personal token. */
  link: string;
  /** The lead behind a personal link, else null. */
  leadId: string | null;
  campaignId: string | null;
  step: JourneyStep;
  status: JourneyStatus;
  about: AboutForm;
  car: CarForm;
  /** Chosen optional add-ons, by `cover:insurerId`. */
  addOns: Readonly<Record<string, readonly string[]>>;
  choice: Choice | null;
  payMethod: PayMethod | null;
  startedOn: string;
  savedOn: string | null;
  paidOn: string | null;
  netFils: number;
  vatFils: number;
  totalFils: number;
  insurerName: string;
  clientId: string | null;
  policyNo: string | null;
  receiptNo: string | null;
  invoiceNo: string | null;
  certificateNo: string | null;
  /** The payment link made for "Send me a payment link". */
  linkUrl: string | null;
}
