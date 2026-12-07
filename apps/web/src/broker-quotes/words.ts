import type { AddOnCode, CoverType, MotorUse, QuoteStatus }
  from "../quotebuilder";

/**
 * The module's plain words (English; Arabic is parked by the owner, so
 * the screens fall back to these). One place, so a word never differs
 * between a list, a page and the PDF.
 */
export const ADD_ON_WORD: Record<AddOnCode, string> = {
  agency_repair: "Agency repair", roadside_help: "Roadside help",
  replacement_car: "Replacement car",
  personal_accident: "Personal accident (driver and passengers)",
  gcc_cover: "GCC cover", off_road: "Off-road cover" };

export const addOnWord = (c: AddOnCode): string => ADD_ON_WORD[c];

export const STATUS_WORD: Record<QuoteStatus, string> = {
  draft: "Draft", issued: "Issued", shared: "Shared with the client",
  accepted: "Accepted", expired: "Expired", declined: "Declined" };

export const COVER_WORD: Record<CoverType, string> = {
  comprehensive: "Comprehensive", third_party: "Third party" };

export const USE_WORD: Record<MotorUse, string> = {
  private: "Private", business: "Business", hire: "Hire" };

export const CLASS_WORD: Record<string, string> = {
  sedan: "Saloon", suv: "SUV", luxury: "Luxury or sports",
  pickup: "Pickup", van: "Van" };

export const EMIRATE_WORD: Record<string, string> = {
  dubai: "Dubai", abu_dhabi: "Abu Dhabi", sharjah: "Sharjah" };

export const RELATION_WORD: Record<string, string> = {
  self: "Main person", spouse: "Spouse", dependant: "Dependant",
  child: "Child", parent: "Parent", employee: "Employee" };

export const CHANNEL_WORD: Record<string, string> = {
  email: "Email", whatsapp: "WhatsApp", phone: "Phone",
  in_person: "In person", portal: "Client app" };

export const DEMO_PANEL = "Demo: quotes come from the sample insurer " +
  "panel.";
export const DEMO_SEND = "Demo: sharing is simulated; nothing is sent.";

/**
 * The screens' own words (builder, list, detail, results, risk forms).
 * English only while Arabic is parked; a function where a sentence
 * carries a value.
 */
export const W = {
  quotations: "Quotations", newQuotation: "New quotation",
  quotation: "Quotation", version: (n: number): string => `Version ${n}`,
  client: "Client", line: "Line", status: "Status",
  validUntil: "Valid until", notIssued: "Not issued",
  recommendedTotal: "Recommended total",
  pastValidDay: "Past its valid-until day",
  notFound: "Quotation not found",
  renewal: (no: string, end: string): string =>
    `Renewal of policy ${no}, ending ${end}. The risk below starts ` +
    "from the current cover.",
  renewalOf: "Renewal of policy",
  carried: (plan: string, emirate: string): string =>
    `Carried over: ${plan}, ${emirate}.`,
  renewalRest: (end: string): string =>
    `, ending ${end}. The risk below starts from the current cover.`,
  onOppLead: "On opportunity",
  stageOf: (stage: string): string => `, stage ${stage}.`,
  clientRisk: "1. Client and risk", prospectName: "Prospect's name",
  onOpp: (id: string, stage: string): string =>
    `On opportunity ${id}, stage ${stage}.`,
  startFrom: (name: string): string => `Start from: ${name}`,
  compare: "2. Compare insurers", theQuotation: "3. The quotation",
  brokerFeeVat: "Broker fee, before VAT (AED)",
  openFor: "Open for the client", notesFor: "Notes for the client",
  termsLabel: "Terms (a plain default is used when empty)",
  issueQuotation: "Issue quotation", saveDraft: "Save draft",
  saveChoices: "Save these choices as a template",
  saveTemplate: "Save template",
  looking: (n: number): string =>
    `You are looking at version ${n}, kept as it was.`,
  backTo: (n: number): string => `Back to version ${n}`,
  pastValid: (d: string | null): string =>
    `This quotation is past its valid-until day (${d}). It can no ` +
    "longer be accepted; mark it as expired or start a new version.",
  issuedOn: "Issued on", opportunity: "Opportunity",
  noneLinked: "None linked", renewsPolicy: "Renews policy",
  shared: "Shared", clientsChoice: "Client's choice",
  declined: "Declined", theInsurer: "the insurer", anOption: "an option",
  downloadPdf: "Download quotation (PDF)",
  openQuotes: "Open quotations", allQuotes: "All quotations",
  listLede: (demo: string, waiting: number): string =>
    `${demo} ${waiting} waiting for the client.`,
  waiting: "Waiting for the client", drafts: "Drafts", accepted: "Accepted",
  atBinding: (opp: string, ins: string, pick: string, on: string)
    : string => `This opportunity (${opp}) is now at binding. Next: the ` +
    `producer places the cover with ${ins}. The client sees: "You ` +
    `chose ${pick} on ${on}. We are arranging your cover with the ` +
    "insurer.\"",
  theOptions: "The options", versions: "Versions",
  whatYouCanDo: "What you can do", shareBy: "Share by",
  shareWithClient: "Share with the client",
  clientChose: "The client chose", toldBy: "Told us by",
  recordAcceptance: "Record acceptance",
  declineReason: "Reason, if the client says no",
  recordDecline: "Record a decline", markExpired: "Mark as expired",
  newVersion: "Make a new version",
  premium: "Premium", brokerFee: "Broker fee", subtotal: "Subtotal",
  total: "Total", recommended: "Recommended", remove: "Remove",
  nothingYet: "Nothing on the quotation yet. Add up to three " +
    "options from the results above.",
  insurerResults: "Insurer results", lowest: "Lowest price",
  samePrice: "Same price",
  cannotQuote: (why: string): string =>
    `Cannot quote this risk: ${emirateCase(why)}`,
  totalVat: "Total with 5% VAT. Premium", excess: "excess",
  deductible: "deductible", notOffered: "Not offered",
  included: "Included", updateOn: "Update on the quotation",
  addTo: "Add to the quotation", upToThree: "Up to three options",
  peopleCovered: "People covered", shareWaiting: (on: string): string =>
    `Shared with the client on ${on}; waiting for their answer.`,
  replacedBy: (n: number): string => `Replaced by version ${n}`,
  recommendedTag: "Recommended",
  maxOptions: "The quotation shows up to three options. Remove one " +
    "to add another.",
  clientsVehicles: "Client's vehicles",
  scanSample: "Scan a SAMPLE registration card",
  scanDemo: "Demo: scanning is simulated; it fills a SAMPLE card, " +
    "fictional.",
  cover: "Cover", vehicleType: "Vehicle type",
  vehicleValue: "Vehicle value (AED)",
  yearMade: "Year of manufacture", use: "Use",
  driversAge: "Driver's age", yearsNoClaim: "Years without a claim",
  registeredIn: "Registered in", coverSoldIn: "Where the cover is sold",
  peopleToCover: (n: number, group: boolean): string =>
    `${n} people to cover (${group ? "company census"
      : "person or family"}). Cover is priced by age band.`,
  age: (band: string): string => `Age ${band}`,
};

/** "... is not sold in abu dhabi." reads "... Abu Dhabi." (the rating
 * engine names an emirate by its key; the broker's page writes it with
 * capitals). */
export function emirateCase(text: string): string {
  return text.replace(/(sold in )([a-z][a-z ]*)\./g, (_m, a: string,
    where: string) => `${a}${where.replace(/\b[a-z]/g,
    (c) => c.toUpperCase())}.`);
}
