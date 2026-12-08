/**
 * The words of the fleets screens and of the multi-car rule (broker
 * edition, W8). Kept in one catalogue so the screens carry no literal
 * text. English only for now: Arabic is parked by the owner, so there
 * is no Arabic table yet; the screens read these English words directly
 * until a native reviewer supplies the Arabic (the project's fallback
 * for a parked language).
 */
export const W = {
  title: "Fleets",
  lede: "Demo: vehicles grouped under one company or family. " +
    "Sample data, not a live policy.",
  empty: "No fleets yet. A company or family with two or more " +
    "vehicles appears here.",
  noVehicles: "This fleet has no vehicles.",
  fleet: "Fleet",
  vehicles: "Vehicles",
  motorPolicies: "Motor policies",
  motorPremium: "Motor premium",
  multiCar: "Multi-car discount",
  discountAtRenewal: "Discount at renewal",
  none: "No multi-car discount",
  company: "Company",
  family: "Family",
  allFleets: "All fleets",
  startRenewal: "Start fleet renewal",
  renewalStarted: "Renewal started on",
  takeBack: "Take back",
  plate: "Plate",
  vehicle: "Vehicle",
  registrationEnds: "Registration ends",
  policy: "Policy",
  noLivePolicy: "No live policy",
  ruleTitle: "Discount rule",
  registrationExpired: "Registration expired on",
  addVehicle: "Add a vehicle",
  removeVehicle: "Remove a vehicle",
  certificate: "Certificate",
  certificateWait: "Certificate after the insurer confirms",
  noCertificate: "No certificate: no live policy",
  scanSample: "Fill from a SAMPLE registration card",
  scanDemo: "Demo: scanning is simulated and fills sample figures.",
  plateLabel: "Plate",
  makeLabel: "Make",
  modelLabel: "Model",
  yearLabel: "Year made",
  valueLabel: "Vehicle value",
  useLabel: "Use",
  classLabel: "Vehicle type",
  regLabel: "Registration ends (year-month-day)",
  effectiveLabel: "Effective date (year-month-day)",
  private: "Private",
  business: "Business",
  chooseVehicle: "Choose the vehicle to remove",
  save: "Record the endorsement",
  why: "Why this figure",
  undo: "Take back",
  history: "Vehicle changes",
  noHistory: "No vehicles added or removed yet.",
  removedTitle: "Removed from the fleet",
  invoiceNone: "No invoice yet",
  raiseCharge: "Raise the charge",
  raiseCredit: "Raise the credit note",
  roundNote: "Each step is rounded half up to the fil.",
  creditNote: "A removal is a credit for the days not used.",
  fleetRenewal: "Fleet renewal",
  demoSample: "Demo",
  sampleMark: "SAMPLE - fictional",
  quotation: "Quotation",
  added: "Added",
  removed: "Removed",
  from: "From",
  /** "Requested by the company (Rashid Karim)". */
  byCompany: (name: string): string =>
    `Requested by the company (${name})`,
  draftCarried: "is a draft with the multi-car discount carried.",
} as const;

/** The state words of an endorsement (the shared states). */
export const STATE_WORD: Record<string, string> = {
  requested: "Requested", "sent-to-insurer": "Sent to the insurer",
  confirmed: "Insurer confirmed", invoiced: "Invoiced",
  credited: "Credit note raised", applied: "Applied" };

/** The next step button, by the state it moves on from. */
export const NEXT_WORD: Record<string, string> = {
  requested: "Send to the insurer",
  "sent-to-insurer": "Record the insurer's confirmation",
  confirmed: "Raise the charge", invoiced: "Mark applied",
  credited: "Mark applied" };

/** Who acts next, in words (BROKER-STATES: the insurer is outside). */
export const WAIT_WORD: Record<string, string> = {
  requested: "Producer: send it to the insurer",
  "sent-to-insurer": "Insurer: reply (simulated)",
  confirmed: "Back office: raise the charge",
  invoiced: "Client: pay the invoice",
  credited: "Back office: apply the credit",
  applied: "Nothing: done" };

/** "8% multi-car discount at renewal", from the band's percentage. */
export const discountText = (pct: string): string =>
  `${pct} multi-car discount at renewal`;

/** "Company fleet of 20 vehicles." */
export const fleetOfText = (kind: string, count: number): string =>
  `${kind} fleet of ${count} vehicles.`;
