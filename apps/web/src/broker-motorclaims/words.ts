/**
 * Every word a person reads on the motor claims screens, in one place.
 * English only: the owner has parked Arabic for the broker edition, so
 * these move into the i18n catalogues (en and ar) when it is lifted.
 * Each "Demo:" line says in plain words that an outside party is
 * simulated; nothing here claims a live connection, a certificate or a
 * ruling by any authority.
 */
export const W = {
  // The list
  listTitle: "Motor claims",
  listLede: "Demo: police report, garages and messages are simulated " +
    "with sample data.",
  segAll: "All claims", segOpen: "Open", start: "Start a motor claim",
  noVehicle: "No vehicle on file",
  coverOf: (kind: string | undefined): string => `${kind ?? "Motor"} cover`,
  colClaim: "Claim", colVehicle: "Vehicle", colStage: "Stage",
  colClaimed: "Claimed", empty: "No motor claims yet.",
  stageIntake: "Intake in progress",
  stageSubmitted: (route: string) => `${route}: submitted`,
  // A claim
  notFound: "Claim not found",
  notFoundLede: "This claim is not in the broker's book.",
  claim: (no: string) => `Motor claim ${no}`,
  whereTo: "Where this claim goes",
  insurer: "Insurer", policy: "Policy", submitted: "Submitted",
  claimed: "Claimed",
  scenarioLater: (name: string) => `The ${name} screens are built in ` +
    "a separate step and appear here once added.",
  // Banner
  rules: "What your policy says", excess: "Excess",
  agency: "Agency repair", network: "The insurer's network garage",
  applies: "Excess applies", notApplies: "Excess does not apply",
  toConfirm: "Excess to be confirmed",
  // Intake
  demoIntake: "Demo: the claims link, the police report reader and the " +
    "messages are simulated with sample data.",
  notMotor: "That policy is not a motor policy.",
  policyWith: (no: string, insurer: string) =>
    `Policy ${no} with ${insurer}.`,
  searchPolicies: "Find a policy",
  searchHint: "Policy number, client or plate",
  policiesShown: (n: number, all: number) => `${n} of ${all} policies`,
  noPolicyMatch: "No policy matches that search.",
  startClaim: "Start the claim", startTitle: "Start a motor claim",
  startLede: "Pick the client's policy. The policy rules show at once.",
  // Report
  report: "Police accident report",
  reportSample: "Police accident report (sample)",
  reportAria: "Sample police report",
  demoReport: "Demo: the reader works on a sample report, not on a real " +
    "document.",
  notRead: "The report has not been read yet.",
  readIt: "Read the sample report", confirmed: "Confirmed",
  confirm: (what: string) => `Confirm ${what}`,
  handlerWill: "Your handler will confirm",
  allConfirmed: "Every field is confirmed.",
  faultTitle: "Fault slip colours",
  // Photos
  photos: "Photos of the car",
  demoPhotos: "Demo: a sample photo is added; nothing is uploaded.",
  allPhotos: "All six photos are in.",
  stillMissing: (list: string) => `Still missing: ${list}.`,
  addPhoto: "Add photo", remove: "Remove",
  takenAt: (t: string) => `Taken at ${t}`,
  // Submit
  need: "What do you need?", pickOne: "Pick one",
  submit: "Submit the claim",
  // The client's own form (client app)
  clientAccount: "What happened",
  clientWhat: "What happened", clientOn: "Date of the accident",
  clientPlace: "Where it happened", saveAccount: "Save what happened",
  accountSaved: "Saved.", saysClient: "The client says",
  submittedByClient: "Submitted by the client",
  clientDemo: "Demo: the photos and the police report are samples " +
    "marked SAMPLE; nothing is uploaded.",
  // Garage
  agencyShops: "Agency workshops", networkGarages: "The insurer's " +
    "network garages",
  near: (place: string) => `near ${place}`,
  demoGarage: "Demo: garages, distances and slots are sample data; the " +
    "garage and the insurer are told in simulation only.",
  choose: "Choose this garage", truck: "Ask for a recovery truck",
  truckAt: (t: string) => `Recovery truck asked for at ${t}`,
  slot: (d: string, t: string) => `Slot ${d} ${t}`,
  // Tracker
  progress: "Repair progress", milestones: "Repair milestones",
  finished: "The repair is finished.",
  closeClaim: "Close the claim", closedLabel: "Claim closed",
  closedBody: "The car was collected and the claim is closed.",
  closedOn: (d: string, t: string) => `Closed on ${d} at ${t}.`,
  stageClosed: "Closed", garageFirst: "Choose a garage first.",
  moveTo: (step: string) => `Move to "${step}"`,
  // History
  history: "What has happened so far",
  demoHistory: "Demo: the insurer, garage and client replies below are " +
    "sample records.",
  insurerRef: "Insurer reference",
  // Outbox
  sent: "Messages sent", demoSent: "Demo: nothing is sent to a real person.",
  noneSent: "No messages yet.",
} as const;
