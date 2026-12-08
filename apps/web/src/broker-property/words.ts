import type { Activity, BuildingType, Construction, CoverCode,
  PropertyLine } from "./types";
import type { PropertyClaimKind, PropertyClaimStatus } from "./claims";
import type { PqStatus } from "./quote";
import type { PlacementStep } from "./policy";
import type { GmStatus } from "../broker-group-medical/state";

/**
 * Every word of company property that a person reads (English only:
 * Arabic is parked for the broker edition). Nothing here promises a
 * price, a cover or a date: the broker's quotation and the insurer's
 * own wording decide, and every outside system is a simulation.
 * `{name}` marks a value.
 */
export const LINE_NAME: Record<PropertyLine, string> = {
  office: "Offices and shops", factory: "Factories and warehouses" };

export const LINE_LEDE: Record<PropertyLine, string> = {
  office: "Property all risks for the building, contents and fit-out, " +
    "with business interruption, money, fidelity guarantee and public " +
    "liability.",
  factory: "Property all risks or fire and allied perils for the " +
    "building, stock and machinery, with machinery breakdown, business " +
    "interruption and goods in transit." };

export const ACTIVITY_NAME: Record<Activity, string> = {
  office: "Office", retail: "Retail shop", warehouse: "Warehouse",
  "light-factory": "Light manufacturing",
  "heavy-factory": "Heavy manufacturing" };

export const BUILDING_NAME: Record<BuildingType, string> = {
  "office-floor": "Office floor", "shop-unit": "Shop unit",
  warehouse: "Warehouse", "factory-shed": "Factory shed",
  "mixed-use": "Mixed use" };

export const CONSTRUCTION_NAME: Record<Construction, string> = {
  concrete: "Concrete", mixed: "Concrete and steel",
  "steel-panel": "Steel frame with panels" };

export const PLAN_LINE: Record<PropertyLine, string> = {
  office: "Offices and shops property",
  factory: "Factories and warehouses property" };

export const COVER_NAME: Record<CoverCode, string> = {
  par: "Property all risks", fire: "Fire and allied perils",
  mb: "Machinery breakdown", bi: "Business interruption",
  money: "Money", fidelity: "Fidelity guarantee",
  liability: "Public liability", transit: "Goods in transit" };

export const COVER_BASIS: Record<CoverCode, string> = {
  par: "Sum insured at the locations", fire: "Sum insured at the locations",
  mb: "Machinery sum", bi: "Gross profit",
  money: "Money limit", fidelity: "Guarantee limit",
  liability: "Liability limit", transit: "Annual goods carried" };

export const QUOTE_STATUS: Record<PqStatus, string> = {
  draft: "Draft", issued: "Issued", shared: "Shared with the company",
  accepted: "Accepted by the company", declined: "Declined",
  expired: "Expired" };

export const STEP_NAME: Record<PlacementStep, string> = {
  placing: "Placed with the insurer (Demo)",
  "cover-confirmed": "Cover note received (Demo)",
  issued: "Policy number issued", paid: "Premium paid" };

export const CLAIM_NAME: Record<PropertyClaimKind, string> = {
  fire: "Fire", water: "Water damage", theft: "Theft",
  machinery: "Machinery breakdown" };

export const CLAIM_STATUS: Record<PropertyClaimStatus, string> = {
  reported: "Reported", "adjuster-assigned": "Loss adjuster assigned",
  assessed: "Loss assessed", settled: "Settled" };

export const CLAIM_NEXT: Record<PropertyClaimStatus, string> = {
  reported: "Your account handler appoints a loss adjuster.",
  "adjuster-assigned": "The loss adjuster visits and assesses the loss.",
  assessed: "The insurer decides the settlement (Demo).",
  settled: "Nothing more to do." };

export const END_STATUS: Record<GmStatus, [string, string]> = {
  requested: ["Requested", "Your account handler checks it today."],
  "sent-to-insurer": ["Sent to the insurer (Demo)",
    "We will tell you when the insurer replies."],
  confirmed: ["Confirmed by the insurer (Demo)",
    "The charge or credit is raised next."],
  invoiced: ["Charge invoiced", "Your account handler applies it."],
  credited: ["Credit recorded", "Your account handler applies it."],
  applied: ["Applied to your policy", "Nothing more to do."] };

export const W = {
  // Public request.
  title: "Get a quotation for your company property",
  lede: "Tell us about your premises. A broker prepares the quotation " +
    "from several insurers and shares it with you; nothing here is a " +
    "price.",
  demo: "Demo: files are read with a simulated reader and nothing is " +
    "sent outside this demo.",
  company: "Your company",
  coName: "Company name", coContact: "Contact name", coEmail: "Email",
  coPhone: "Phone", coEmirate: "Emirate",
  licence: "Your trade licence",
  line: "What kind of business",
  activity: "Main activity",
  detailOffice: "What the business does",
  detailFactory: "What the business makes, stores or sells",
  locations: "Your locations",
  location: "Location {n}",
  addLocation: "Add a location", removeLocation: "Remove this location",
  locName: "Name of the location", locArea: "Area",
  locEmirate: "Emirate", locBuilding: "Building type",
  locConstruction: "Construction",
  protection: "Fire protection",
  sprinklers: "Sprinklers", alarms: "Fire alarm",
  civil: "Civil defence certificate",
  civilValid: "Valid", civilExpired: "Expired", civilNone: "None",
  sums: "Sums insured at this location, in AED",
  sumBuilding: "Building", sumContents: "Contents",
  sumFitOut: "Fit-out", sumStock: "Stock", sumMachinery: "Machinery",
  schedule: "Location and asset schedule",
  scheduleHelp: "Upload your schedule (a spreadsheet) and the " +
    "locations fill in. You can still change them.",
  scheduleUsed: "Filled {n} locations from the schedule.",
  civilUpload: "Civil defence certificate",
  covers: "Covers wanted",
  coverNote: "Sums for these covers are asked below.",
  grossProfit: "Gross profit for a year, in AED",
  months: "Months to cover after a loss",
  money: "Money limit, in AED",
  fidelity: "Fidelity guarantee limit, in AED",
  liability: "Public liability limit, in AED",
  transit: "Goods carried in a year, in AED",
  history: "Loss history",
  claims3y: "Claims in the last three years",
  claimsAed: "Total paid or claimed, in AED",
  send: "Send the request",
  need: "Still needed: {what}.",
  doneTitle: "Thank you. We have your request.",
  doneText: "A broker will prepare the quotation and share it with " +
    "you. Nothing has been sent to an insurer.",
  doneRef: "Your reference is {ref}.",
  again: "Make another request",
  notFound: "This page is not here.",
  // Staff.
  staffTitle: "Company property",
  staffLede: "Offices, shops, warehouses and factories: requests, " +
    "quotations from several insurers, placing, policies, changes and " +
    "claims.",
  requests: "Requests to quote",
  requestsNone: "No property requests are waiting.",
  prepare: "Prepare the quotation",
  quotations: "Quotations", quotationsNone: "No property quotations yet.",
  policies: "Property policies", policiesNone: "No property policies.",
  claims: "Property claims", claimsNone: "No property claims.",
  changes: "Changes asked for", changesNone: "No changes are waiting.",
  from: "From", client: "Company", insurer: "Insurer", premium: "Premium",
  renews: "Ends", status: "Status", number: "Number", open: "Open",
  newPolicy: "New policy", survey: "Survey",
  builder: "Property quotation {id}",
  riskTitle: "The risk",
  totalInsured: "Total sum insured",
  panel: "Insurers", panelLede: "Each Demo insurer rates the same risk. " +
    "The rate is per mille of the sum insured.",
  rate: "Rate", perMille: "{n} per mille", net: "Net premium",
  deductibles: "Deductibles", subLimits: "Sub-limits",
  exclusions: "Exclusions", addOption: "Add to the quotation",
  cannot: "Cannot quote: {why}", chosen: "On the quotation",
  recommended: "Recommended", markRecommended: "Recommend this one",
  removeOption: "Take off", why: "Why this figure",
  brokerFee: "Broker fee before VAT, in AED",
  vat: "VAT 5%", total: "Total",
  surveyTitle: "Survey", surveyYes: "Survey required before cover " +
    "starts", surveyNo: "No survey needed on what we know",
  surveyNote: "Survey note", surveyRecs: "Risk recommendations",
  saveDraft: "Save draft", issue: "Issue the quotation",
  share: "Share with the company", revise: "Make a new version",
  shared: "Shared with the company on {day}. Waiting for their answer.",
  validUntil: "Open until {day}.",
  accepted: "Accepted by the company on {day}.",
  bindTitle: "Bind and issue",
  place: "Place with the insurer (Demo)",
  confirm: "Record the insurer's cover note (Demo)",
  issuePolicy: "Issue the policy number",
  markPaid: "Record the premium as paid",
  invoice: "Invoice {no}",
  invoiceNote: "The premium invoice is in the premium book.",
  commission: "Commission on the insurer's statement",
  commissionNote: "Expected {amount} ({pct} of the net premium). It is " +
    "paid when the insurer's statement arrives, not on this policy.",
  renewal: "Renewal",
  renewalLine: "{n} days to the end of the year. Reminders at 45, 30 " +
    "and 15 days.",
  renewalEnded: "The policy year has ended.",
  window: "{n}-day renewal reminder",
  sampleSchedule: "Policy schedule (sample PDF)",
  sampleCertificate: "Certificate (sample PDF)",
  endorsements: "Changes this year",
  claimsOn: "Claims on this policy",
  advance: "Move on one step",
  readOnly: "This seat can read but not change.",
  figRequests: "Requests waiting", figQuotes: "Open quotations",
  figPolicies: "Policies in force", figRenewals: "Renewals due",
  figClaims: "Open claims", seeded: "Existing",
  startQuote: "Prepare the quotation", openQuote: "Open",
  newVersion: "Version {n}", back: "All property",
  noOptions: "Add up to three insurers below.",
  fee0: "No broker fee", saved: "Saved.",
  insurerCannot: "Cannot quote",
  ratePer: "{n} per mille of {base}",
  overall: "Overall {n} per mille",
  accessNote: "Only the quotation's owner or a manager changes it.",
  stepSend: "Send to the insurer (Demo)",
  stepReply: "Record the insurer's reply (Demo)",
  stepCharge: "Raise the charge", stepCredit: "Record the credit",
  stepApply: "Apply to the policy", takeBack: "Take back",
  requestedBy: "Requested by {who}",
  noEndorse: "No changes this year.",
  renewalQuote: "Start the renewal quotation",
  renewalNone: "Not due yet.",
  reasons: "Why",
  location1: "{label}: {area}, {emirate}",
  protectionLine: "{a}, {b}, civil defence certificate {c}",
  sprinklersYes: "sprinklers", sprinklersNo: "no sprinklers",
  alarmsYes: "fire alarm", alarmsNo: "no fire alarm",
  sampleNote: "Demo: sample documents only.",
  claimStep: "Move claim on: {to}",
  estimate: "Estimate",
  photosN: "{n} photos",
  placed: "Placed on {day}", confirmed: "Cover note on {day}",
  issuedOn: "Policy number issued on {day}",
  paidOnDay: "Premium paid on {day}",
  waitClient: "Waiting for the company's answer.",
  waitInsurer: "Waiting for the insurer (Demo).",
  nothingYet: "Nothing to do yet.",
  fromRequest: "From request {id}",
  feeLine: "Broker fee {amount}",
  renewalsTitle: "Company property renewals",
  optionLine: "{insurer}: {total} for the year",
  pending: "Waiting for your broker",
  yourChanges: "Your open changes",
  yourClaims: "Your property claims",
  noClaims: "No property claims yet.",
  chooseOne: "Choose a policy",
  changeKind: "What do you want to change",
  newLocationName: "Name of the new location",
  previewTitle: "What it will cost",
  needChange: "Choose a location and a date inside the policy year.",
  noPolicies: "You have no property policy to change yet.",
  askShort: "Ask for a property quotation",
  quoteTitle: "Quotation {id}",
  surveyFlag: "A survey is needed before cover starts.",
  surveyNoFlag: "No survey is needed on what we know.",
  openUntil: "Open until {day}",
  accepting: "Accepting an option tells your broker to place the cover " +
    "with that insurer. Nothing is paid yet.",
  placedLine: "Your broker is placing the cover (Demo).",
  issuedLine: "Policy {no} was issued.",
  changeSent: "Your change was sent. Your account handler checks it " +
    "today.",
  // Company app.
  appTitle: "Property",
  appLede: "Your offices, shops, warehouses and factories.",
  appNone: "Your company has no property policy in force.",
  appQuote: "Ask for a property quotation",
  quotesWaiting: "Quotations to answer",
  accept: "Accept this option", acceptedOn: "You accepted on {day}.",
  decline: "Decline",
  yearly: "Yearly cost, with 5% VAT",
  insuredAt: "Insured at {where}",
  locationsOf: "Locations",
  documents: "Documents",
  changeTitle: "Change your policy",
  addLoc: "Add a location", changeSum: "Change a sum insured",
  effective: "From", chooseLocation: "Choose the location",
  newSum: "New {what}, in AED",
  charge: "Extra premium for the days left, with VAT: {amount}",
  credit: "Credit for the days left, with VAT: {amount}",
  working: "How we worked it out",
  workingLine: "Annual {annual} x {days} of {term} days = {pro}, then " +
    "5% VAT {vat}.",
  sendChange: "Send the change",
  claimTitle: "Start a property claim",
  claimKind: "What happened", claimDay: "Day of the loss",
  claimWhat: "What happened, in a sentence or two",
  claimEstimate: "Rough cost of the damage, in AED",
  photos: "Photos", addPhoto: "Add a sample photo",
  photoNote: "Demo: sample photos only; nothing is uploaded.",
  startClaim: "Send the claim",
  claimSent: "Your claim {id} was sent.",
  premiumDue: "Premium to pay",
  payCard: "Pay by card (Demo)", paid: "Paid on {day}",
  notYours: "This page is for company contacts.",
  sample: "SAMPLE - fictional",
  demoPdf: "Demo: this page stands in for the real document. It is " +
    "not issued by an insurer.",
} as const;

export const say = (key: keyof typeof W, v: Record<string, string |
  number> = {}): string => W[key].replace(/\{(\w+)\}/g, (_m, k: string) =>
  String(v[k] ?? `{${k}}`));
