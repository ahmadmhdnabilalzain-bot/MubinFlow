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
} as const;

/** "8% multi-car discount at renewal", from the band's percentage. */
export const discountText = (pct: string): string =>
  `${pct} multi-car discount at renewal`;

/** "Company fleet of 20 vehicles." */
export const fleetOfText = (kind: string, count: number): string =>
  `${kind} fleet of ${count} vehicles.`;
