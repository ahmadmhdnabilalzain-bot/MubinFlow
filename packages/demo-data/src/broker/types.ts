import type { Fils } from "@payroll/engine";

/**
 * Broker data set: every type (session F0b). Imported by its own path,
 * `@payroll/demo-data/broker/types`; the package barrel is frozen.
 *
 * FICTIONAL: every insurer, health administrator (TPA), hospital,
 * garage, client, company and person is invented, and every company
 * name carries the word "Demo". Money is whole fils (`Fils`, a bigint
 * worked out with the engine). Dates are ISO text, never a Date: the
 * demo's today is `BROKER_TODAY` (Tuesday 27 October 2026).
 */

/** "YYYY-MM-DD". */
export type IsoDate = string;
/** "YYYY-MM-DDTHH:MM" (demo time, no zone). */
export type IsoDateTime = string;

/** The demo's today (the demo clock's day): Tuesday 27 October 2026. */
export const BROKER_TODAY: IsoDate = "2026-10-27";
/** The demo clock's moment: follow-up targets are read against it. */
export const BROKER_NOW: IsoDateTime = "2026-10-27T10:00";
/** The commission statement month the demo reconciles. */
export const BROKER_STATEMENT_MONTH = "2026-10";
/** VAT on premiums and brokerage, in basis points (5%). */
export const BROKER_VAT_BPS = 500n;

// ---------------------------------------------------------------- staff

/**
 * Seat slots of the broker's staff. F0a builds the people; this data
 * set refers to them by code only. PB = principal broker (gm seat),
 * SM = sales team manager (manager seat), PR = producer and AH =
 * account handler (employee seat), BO = back office (finance_officer
 * and accountant seats).
 */
export type StaffSlot =
  | "PB-01" | "SM-01" | "PR-01" | "PR-02" | "PR-03"
  | "AH-01" | "AH-02" | "BO-01" | "BO-02";

// ------------------------------------------------------------ reference

export type BrokerLine = "motor" | "medical";
/** A line of cover a policy can be in: the quotation lines and home. */
export type CoverLine = BrokerLine | "home";
/** The three commission lines an insurer pays a rate for. */
export type CommissionLine =
  | "motor" | "medical_individual" | "medical_group" | "home";

export type PolicyKind =
  | "motor_comprehensive" | "motor_third_party"
  | "medical_individual" | "medical_family" | "medical_group"
  | "home";

export type Emirate = "Dubai" | "Abu Dhabi" | "Sharjah";

export interface ContactPoint {
  name: string;
  phone: string;
  email: string;
}

export interface Insurer {
  id: string;
  /** Always carries "Demo", for example "Najma Demo Insurance". */
  name: string;
  /** Takaful (cooperative) insurer or a conventional one. */
  model: "conventional" | "takaful";
  lines: readonly BrokerLine[];
  /** Commission rate in basis points of the net premium, by line. */
  commissionBps: Readonly<Record<Exclude<CommissionLine, "home">, bigint>>;
  claimsContact: ContactPoint;
  paymentTerms: {
    /** Days after the broker issues the invoice that cover must be
     * paid for (credit period to the insurer). */
    premiumDueDays: number;
    /** Day of the following month the commission statement is paid. */
    commissionPaidByDay: number;
    note: string;
  };
}

/** Third-party health administrator (TPA). Fictional. */
export interface Tpa {
  id: string;
  name: string;
  contact: ContactPoint;
  /** Typical days to answer a pre-authorisation request. */
  preAuthTurnaroundDays: number;
  /** Insurers whose medical claims it administers. */
  insurerIds: readonly string[];
}

export type NetworkTier = "premier" | "standard" | "essential";

export interface Facility {
  id: string;
  networkId: string;
  name: string;
  kind: "hospital" | "clinic";
  emirate: Emirate;
}

export interface HospitalNetwork {
  id: string;
  name: string;
  tier: NetworkTier;
  facilities: readonly Facility[];
}

// -------------------------------------------------------------- clients

export type Channel = "call" | "sms" | "email" | "whatsapp";
export type ConsentPurpose =
  | "marketing" | "call_recording" | "data_sharing";

/** One recorded answer. The latest record per purpose is in force. */
export interface ConsentRecord {
  id: string;
  clientId: string;
  purpose: ConsentPurpose;
  granted: boolean;
  at: IsoDateTime;
  /** How the answer was collected. */
  channel: Channel | "in_person" | "web_form";
  recordedBy: StaffSlot;
}

export type HouseholdRelation =
  | "head" | "spouse" | "child" | "parent";

export type ClientSegment =
  | "individual" | "household_head" | "household_member" | "company";

export type LeadSource =
  | "referral" | "walk_in" | "website" | "campaign" | "partner"
  | "renewal_inbound" | "cold_call";

export interface BrokerClient {
  id: string;
  kind: "individual" | "company";
  /** Person's full name, or the company's name (carries "Demo"). */
  name: string;
  segment: ClientSegment;
  householdId?: string;
  relation?: HouseholdRelation;
  /** The household head this person is a dependant of. */
  dependantOfId?: string;
  /** Named beneficiary of the head's personal accident benefit. */
  isBeneficiary?: boolean;
  dob?: IsoDate;
  nationality?: string;
  /** Fake Emirates ID (fails its check digit); see fake-ids.ts. */
  emiratesId?: string;
  emiratesIdMasked?: string;
  emiratesIdExpiry?: IsoDate;
  /** Residence visa, where relevant (not for a citizen). */
  visaExpiry?: IsoDate;
  visaEmirate?: Emirate;
  phone: string;
  email: string;
  emirate: Emirate;
  preferredChannel: Channel;
  /** Company clients: the person the producer deals with. */
  contactPerson?: ContactPoint & { role: string };
  tradeLicenceNo?: string;
  trn?: string;
  industry?: string;
  employeeCount?: number;
  leadSource: LeadSource;
  clientSince: IsoDate;
  producer: StaffSlot;
  handler: StaffSlot;
}

export interface Household {
  id: string;
  name: string;
  headId: string;
  spouseId?: string;
  childIds: readonly string[];
  /** Clients named beneficiary (benefit holders). */
  beneficiaryIds: readonly string[];
}

// ------------------------------------------------------------- vehicles

export type VehicleClass =
  | "saloon" | "suv" | "pickup" | "van" | "luxury" | "sports";

export interface Vehicle {
  id: string;
  /** The client (person or company) the vehicle is registered to. */
  ownerId: string;
  fleetId?: string;
  make: string;
  model: string;
  year: number;
  class: VehicleClass;
  use: "private" | "business";
  valueFils: Fils;
  /** Fictional format: emirate code, letter, number, e.g. "DX A 4821". */
  plate: string;
  registrationExpiry: IsoDate;
  /** Colour of the sample registration card. */
  colour: string;
}

export interface Fleet {
  id: string;
  companyId: string;
  name: string;
  vehicleIds: readonly string[];
}

// ------------------------------------------------------------- policies

/**
 * Placement and policy states (docs/briefs/BROKER-STATES.md). The data
 * uses live, renewal-due (in force, ends within 45 days), renewed (a
 * prior term), lapsed and cancelled; placing, cover-confirmed and
 * issued are for the placement flow to set at run time.
 */
export type PolicyStatus =
  | "placing" | "cover-confirmed" | "issued" | "live" | "renewal-due"
  | "renewed" | "lapsed" | "cancelled";

/** Cover is in force: live or renewal-due. */
export const IN_FORCE: readonly PolicyStatus[] = ["live", "renewal-due"];

/** The home a home policy covers (fictional address, plain words). */
export interface HomeDetails {
  address: string;
  emirate: Emirate;
  dwelling: "apartment" | "villa";
  tenure: "owner" | "tenant";
  areaSqm: number;
  builtYear: number;
  /** Covers taken, with the sum insured of each, in whole fils. */
  covers: readonly { id: string; label: string;
    sumFils: number }[];
  /** Excess lines in plain words, e.g. "Contents: AED 250". */
  excess: readonly string[];
  /** Optional covers and terms in plain words. */
  terms: readonly string[];
}

export interface Policy {
  id: string;
  policyNo: string;
  clientId: string;
  kind: PolicyKind;
  insurerId: string;
  planName: string;
  /** Medical plan id (rating facts) for medical policies. */
  medicalPlanId?: string;
  status: PolicyStatus;
  start: IsoDate;
  end: IsoDate;
  /** Motor: agreed value. Medical: annual limit per member. */
  sumInsuredFils: Fils;
  /** Plain-text limits, e.g. "Excess AED 500; agency repair". */
  limits: string;
  /** Net premium before VAT. */
  premiumFils: Fils;
  vatFils: Fils;
  /** premiumFils + vatFils (broker fee is a separate invoice line). */
  totalFils: Fils;
  vehicleIds: readonly string[];
  /** Home policies: the home and what is covered (home-online.ts). */
  home?: HomeDetails;
  /** Individual and family medical: the people covered. */
  coveredClientIds: readonly string[];
  /** Group medical: member ids (GroupMember). */
  memberIds: readonly string[];
  producer: StaffSlot;
  handler: StaffSlot;
  /** The policy this one renews, and the one that replaced it. */
  renewsPolicyId?: string;
  renewedByPolicyId?: string;
  cancelledOn?: IsoDate;
  cancelReason?: string;
  issuedOn: IsoDate;
}

export type EndorsementState =
  | "requested" | "sent-to-insurer" | "confirmed" | "invoiced"
  | "credited" | "applied";

export type EndorsementKind =
  | "addition" | "deletion" | "newborn" | "vehicle_change";

export interface Endorsement {
  id: string;
  policyId: string;
  kind: EndorsementKind;
  effectiveOn: IsoDate;
  /** The member, vehicle or person it is about. */
  subjectId: string;
  description: string;
  /** Full-year premium change the endorsement is worked from. */
  annualDeltaFils: Fils;
  /** Days left in the policy year from the effective date. */
  daysRemaining: number;
  /** Days in the policy year. */
  termDays: number;
  /** Pro-rata amount: annualDeltaFils x days / term (engine mulDiv).
   * Negative for a deletion (a credit). Net of VAT. */
  proRataFils: Fils;
  status: EndorsementState;
  requestedOn: IsoDate;
}

// -------------------------------------------------- group medical members

export type AgeBand =
  | "0-17" | "18-30" | "31-40" | "41-50" | "51-60" | "61+";

export interface GroupMember {
  id: string;
  companyId: string;
  policyId: string;
  name: string;
  relation: "employee" | "spouse" | "child";
  /** The employee member a spouse or child depends on. */
  dependantOfId?: string;
  gender: "female" | "male";
  dob: IsoDate;
  ageBand: AgeBand;
  emiratesId: string;
  emiratesIdMasked: string;
  emiratesIdExpiry: IsoDate;
  visaExpiry: IsoDate;
  emirate: Emirate;
  joinedOn: IsoDate;
  leftOn?: IsoDate;
  /** Joined or left in the current month (October 2026). */
  movement?: "joiner" | "leaver";
  annualPremiumFils: Fils;
}

// -------------------------------------------------- opportunities, quotes

export type BrokerStage =
  | "lead_intake" | "risk_assessment" | "insurer_submission"
  | "quote_comparison" | "binding" | "issued";

/** The facts a lead score is worked from. */
export interface LeadFacts {
  source: LeadSource;
  /** Hours the producer took to first respond. */
  firstResponseHours: number;
  contactAttempts: number;
  hasRenewalDate: boolean;
  /** Days until the current cover ends, if known. */
  daysToCurrentExpiry?: number;
  /** Cover already with the broker for another line. */
  existingClient: boolean;
  documentsShared: number;
  budgetSignal: "none" | "stated" | "firm";
  isCompany: boolean;
  /** Vehicles or members to cover. */
  riskCount: number;
}

export interface Opportunity {
  id: string;
  /** Existing client, or a prospect not yet a client. */
  clientId?: string;
  prospectName: string;
  line: BrokerLine;
  stage: BrokerStage;
  stageSince: IsoDate;
  createdOn: IsoDate;
  lastActivityOn: IsoDate;
  owner: StaffSlot;
  expectedPremiumFils: Fils;
  facts: LeadFacts;
  quoteIds: readonly string[];
  note: string;
}

export interface QuoteOption {
  insurerId: string;
  planName: string;
  premiumFils: Fils;
  /** Excess (motor) or co-pay summary (medical). */
  terms: string;
  recommended: boolean;
}

export interface Quote {
  id: string;
  opportunityId: string;
  version: number;
  status:
    | "draft" | "issued" | "shared" | "accepted" | "declined" | "expired";
  createdOn: IsoDate;
  validUntil: IsoDate;
  options: readonly QuoteOption[];
  brokerFeeFils: Fils;
  /** Subtotal (option + fee), VAT and total, in fils. */
  subtotalFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
  sharedAt?: IsoDateTime;
  sharedVia?: Channel;
  acceptedAt?: IsoDateTime;
  acceptedVia?: Channel;
  acceptedInsurerId?: string;
}

// --------------------------------------------------------------- claims

export type ClaimKind = "motor" | "medical_reimbursement" | "pre_auth";

/** Motor claim states (BROKER-STATES.md): common, then by route. */
export type MotorClaimState =
  | "started" | "submitted" | "received" | "sent-to-insurer"
  | "registered"
  // garage repair
  | "surveyor-inspection" | "repair-order-issued" | "parts-ordered"
  | "in-repair" | "ready-for-collection"
  // cash reimbursement
  | "documents-needed" | "documents-complete" | "packet-sent"
  | "insurer-reviewing" | "paid"
  // total loss
  | "valuation" | "checklist" | "settled"
  | "declined" | "closed";

/** Medical claim and pre-approval states. */
export type MedicalClaimState =
  | "submitted" | "received" | "sent-to-tpa" | "tpa-reviewing"
  | "accepted" | "declined" | "more-information-needed" | "paid"
  | "authorised" | "closed";

export type ClaimState = MotorClaimState | MedicalClaimState;
export type ClaimActor =
  StaffSlot | "client" | "insurer" | "tpa" | "garage";

export interface ClaimStatusEntry {
  status: ClaimState;
  at: IsoDateTime;
  by: ClaimActor;
  note: string;
}

export interface ClaimFollowUp {
  id: string;
  dueOn: IsoDate;
  doneOn?: IsoDate;
  owner: StaffSlot;
  note: string;
}

export interface Claim {
  id: string;
  claimNo: string;
  kind: ClaimKind;
  policyId: string;
  clientId: string;
  /** The person treated (medical) or driver (motor). */
  claimantName: string;
  insurerId: string;
  tpaId?: string;
  facilityId?: string;
  incidentOn: IsoDate;
  filedOn: IsoDate;
  claimedFils: Fils;
  settledFils?: Fils;
  status: ClaimState;
  /** Every state the claim has been in, with its time (milestones). */
  history: readonly ClaimStatusEntry[];
  followUps: readonly ClaimFollowUp[];
  handler: StaffSlot;
  summary: string;
  /** Motor claims only. */
  motor?: MotorClaimDetail;
}

// ------------------------------------------------------- motor claims

export type ClaimRoute = "garage" | "reimbursement" | "total-loss";
/** Labels only; the owner confirms what each colour means. */
export type FaultSlip = "green" | "red" | "white";
export type PhotoAngle =
  | "front" | "rear" | "left-side" | "right-side" | "damage-close-up"
  | "odometer";
export type ClaimDocumentKind =
  | "police-report" | "driving-licence" | "registration-card"
  | "tax-invoices" | "proof-of-payment" | "before-after-photos"
  | "iban-certificate" | "finance-clearance-letter"
  | "vehicle-cancellation-certificate" | "spare-keys";

export interface PoliceReportFacts {
  reportDate: IsoDate;
  reportNo: string;
  plate: string;
  faultSlip: FaultSlip;
}

export interface ClaimPhoto {
  angle: PhotoAngle;
  takenAt: IsoDateTime;
}

export interface ClaimDocumentStatus {
  kind: ClaimDocumentKind;
  present: boolean;
}

/** Total loss payout worked step by step, in fils. */
export interface TotalLossPayout {
  insuredValueFils: Fils;
  vehicleAgeYears: number;
  depreciationBps: bigint;
  depreciationFils: Fils;
  excessFils: Fils;
  payoutFils: Fils;
}

export interface MotorClaimDetail {
  route: ClaimRoute;
  vehicleId: string;
  /** The insurer's own reference, once registered. */
  insurerReference?: string;
  police: PoliceReportFacts;
  photos: readonly ClaimPhoto[];
  documents: readonly ClaimDocumentStatus[];
  /** True when the insured was at fault, by the fault slip. */
  atFault: boolean;
  /** Excess that applies to this claim (zero when not at fault and
   * the policy says so). */
  excessAppliedFils: Fils;
  /** Garage route. */
  garageId?: string;
  recoveryTruck?: boolean;
  /** Reimbursement route. */
  packetRef?: string;
  /** Total loss route. */
  payout?: TotalLossPayout;
}

/** Terms of a comprehensive motor policy that claims depend on. */
export interface MotorPolicyTerms {
  policyId: string;
  repairType: "agency" | "network-garage";
  excessFils: Fils;
  /** Excess applies only when the insured is at fault, or always. */
  excessAppliesWhen: "at-fault" | "always";
  replacementCar: boolean;
  roadsideHelp: boolean;
  cashSettlementAllowed: boolean;
  /** Cash settlement or self-repair needs the insurer's agreement. */
  insurerAgreementFirst: boolean;
  /** Total loss: depreciation by vehicle age (years up to, bps of the
   * insured value). */
  depreciation: readonly { upToYears: number; bps: bigint }[];
  financeCompany?: string;
}

export interface Garage {
  id: string;
  insurerId: string;
  /** Always carries "Demo". */
  name: string;
  emirate: Emirate;
  /** Agency (brand dealer) repair, or the insurer's network garage. */
  agency: boolean;
  /** Distance from the client's emirate centre, in km (sample). */
  distanceKm: number;
}

/** Follow-up targets per insurer: settings, not promises. */
export interface InsurerClaimSettings {
  insurerId: string;
  hoursToRegister: number;
  hoursToIssueRepairOrder: number;
}

/** A reply in the shared claims inbox (simulated). */
export interface InsurerMessage {
  id: string;
  insurerId: string;
  at: IsoDateTime;
  subject: string;
  body: string;
  /** The reference the reply quotes (insurer's own), if any. */
  reference?: string;
  /** Set when matched by reference; unmatched ones wait to be filed. */
  claimId?: string;
  status: "matched" | "to-file";
}

// ------------------------------------------------------------- premiums

export type InvoiceKind = "premium" | "endorsement" | "broker_fee";
/** Premium and payment states (BROKER-STATES.md). */
export type InvoiceStatus =
  | "invoiced" | "link-sent" | "paid" | "part-paid" | "overdue"
  | "credited" | "refunded";
export type PaymentMethod = "card" | "wallet" | "transfer" | "instalment";

export interface PremiumInvoice {
  id: string;
  invoiceNo: string;
  clientId: string;
  policyId?: string;
  endorsementId?: string;
  kind: InvoiceKind;
  issuedOn: IsoDate;
  dueOn: IsoDate;
  netFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
  /** State on the demo day; `pastDueByClient` lists what is late. */
  status: InvoiceStatus;
}

export interface Payment {
  id: string;
  invoiceId: string;
  clientId: string;
  at: IsoDateTime;
  amountFils: Fils;
  method: PaymentMethod;
  paymentLinkId?: string;
  instalmentPlanId?: string;
}

export interface Instalment {
  n: number;
  dueOn: IsoDate;
  amountFils: Fils;
  paymentId?: string;
}

export interface InstalmentPlan {
  id: string;
  invoiceId: string;
  clientId: string;
  instalments: readonly Instalment[];
}

/** Simulated: the link never leads anywhere ("Demo payment link"). */
export interface PaymentLink {
  id: string;
  invoiceId: string;
  clientId: string;
  /** Looks like https://pay.demo.example/<code>; fictional. */
  url: string;
  createdAt: IsoDateTime;
  expiresOn: IsoDate;
  sentVia: Channel;
  status: "sent" | "opened" | "paid" | "expired";
}

// ---------------------------------------------------------- commissions

export interface CommissionSplit {
  /** A staff slot, or "HOUSE" for the broker's own share. */
  payee: StaffSlot | "HOUSE";
  bps: number;
  fils: Fils;
}

/** What the insurer owes the broker on one policy (before the
 * insurer's statement says otherwise). */
export interface ExpectedCommission {
  id: string;
  policyId: string;
  /** The policy number the insurer's statement should print. */
  policyNo: string;
  insurerId: string;
  line: CommissionLine;
  kind: StatementLineKind;
  /** Set for an endorsement's commission. */
  endorsementId?: string;
  month: string;
  /** Net premium the rate applies to (negative for a clawback). */
  basisFils: Fils;
  rateBps: bigint;
  /** Negative for a clawback. */
  expectedFils: Fils;
  /** Earlier months are received; October is matched or mismatch. */
  status: CommissionState;
  splits: readonly CommissionSplit[];
}

export type CommissionState =
  | "expected" | "on-statement" | "matched" | "mismatch" | "resolved"
  | "received";

export type StatementLineKind =
  | "new_business" | "renewal" | "endorsement" | "clawback";

export interface StatementLine {
  id: string;
  /** What the insurer printed; may name a policy the broker lacks. */
  policyNo: string;
  policyId?: string;
  kind: StatementLineKind;
  /** Set on an endorsement line (one policy may have several). */
  endorsementId?: string;
  basisFils: Fils;
  rateBps: bigint;
  /** Negative for a clawback. */
  commissionFils: Fils;
}

export interface InsurerStatement {
  id: string;
  insurerId: string;
  month: string;
  receivedOn: IsoDate;
  lines: readonly StatementLine[];
  totalFils: Fils;
}

export type MismatchKind =
  | "missing_policy" | "wrong_rate" | "clawback" | "not_in_book";

export interface StatementMismatch {
  kind: MismatchKind;
  insurerId: string;
  policyNo: string;
  policyId?: string;
  expectedFils: Fils;
  receivedFils: Fils;
  differenceFils: Fils;
  note: string;
}

// ------------------------------------------------------------- messages

export interface BrokerMessage {
  id: string;
  clientId: string;
  channel: Channel;
  direction: "in" | "out";
  at: IsoDateTime;
  staff: StaffSlot;
  subject?: string;
  body: string;
  /** Calls only. */
  durationSec?: number;
  /** Calls only: recording consent in force when the call was made. */
  recordingConsent?: boolean;
  recorded?: boolean;
  quoteId?: string;
  event?: "quote_shared" | "quote_accepted" | "renewal_reminder";
}

// ------------------------------------------------------------ documents

export type DocumentKind =
  | "registration_card" | "emirates_id" | "licence"
  | "policy_schedule" | "certificate";

/** Metadata only; any image is drawn later and marked SAMPLE. */
export interface ClientDocument {
  id: string;
  clientId: string;
  kind: DocumentKind;
  title: string;
  fileName: string;
  vehicleId?: string;
  policyId?: string;
  issuedOn?: IsoDate;
  expiresOn?: IsoDate;
  uploadedOn: IsoDate;
  uploadedBy: StaffSlot;
  sample: true;
}

// ------------------------------------------------- renewals, app invites

export type RenewalState =
  | "reminder-45" | "reminder-30" | "reminder-15" | "renewal-quoted"
  | "accepted" | "paid" | "renewed" | "lapsed";

/** Where each renewal-due or lapsed policy stands today. */
export interface RenewalRecord {
  policyId: string;
  state: RenewalState;
  quotedOn?: IsoDate;
}

export type AppInviteState =
  | "not-sent" | "sent" | "opened" | "account-ready" | "signed-in"
  | "expired";

export interface AppInvite {
  id: string;
  clientId: string;
  state: AppInviteState;
  sentOn?: IsoDate;
  sentVia?: Channel;
}

// -------------------------------------------------------- rating facts

export interface ValueBand {
  /** Upper bound of the band in fils (the last band is open). */
  upToFils: Fils | null;
  /** Comprehensive base rate, basis points of the vehicle value. */
  rateBps: bigint;
}

export type AddOnKind =
  | "agency_repair" | "roadside_help" | "replacement_car"
  | "personal_accident" | "gcc_cover" | "off_road";

export interface AddOnOffer {
  kind: AddOnKind;
  mode: "included" | "optional" | "not_offered";
  /** Annual price when optional; zero otherwise. */
  priceFils: Fils;
}

export interface FactorBand {
  min: number;
  max: number;
  /** Multiplier in basis points (10000 = x1.00). */
  factorBps: bigint;
}

export interface MotorRating {
  insurerId: string;
  bands: Readonly<Record<VehicleClass, readonly ValueBand[]>>;
  minimumPremiumFils: Fils;
  /** Driver age factors (age in whole years). */
  driverAge: readonly FactorBand[];
  /** Years without a claim factors. */
  noClaimsYears: readonly FactorBand[];
  /** Third-party annual price by vehicle class. */
  thirdPartyFils: Readonly<Record<VehicleClass, Fils>>;
  excessFils: Fils;
  addOns: readonly AddOnOffer[];
}

export interface MedicalPlan {
  id: string;
  insurerId: string;
  name: string;
  annualLimitFils: Fils;
  networkTier: NetworkTier;
  coPayPct: number;
  deductibleFils: Fils;
  /** Null when maternity is not covered. */
  maternityLimitFils: Fils | null;
  dentalLimitFils: Fils;
  opticalLimitFils: Fils;
  waitingPeriods: {
    preExistingMonths: number;
    maternityMonths: number;
    chronicMonths: number;
  };
  emirates: readonly Emirate[];
  /** Annual premium per member (net of VAT), by age band. */
  premiumByBandFils: Readonly<Record<AgeBand, Fils>>;
}

// ----------------------------------------------------------- the whole

export interface BrokerRatingFacts {
  motor: readonly MotorRating[];
  medical: readonly MedicalPlan[];
}

/** Everything the broker modules read, built by `buildBrokerBook`. */
export interface BrokerBook {
  today: IsoDate;
  insurers: readonly Insurer[];
  tpas: readonly Tpa[];
  networks: readonly HospitalNetwork[];
  clients: readonly BrokerClient[];
  households: readonly Household[];
  consents: readonly ConsentRecord[];
  vehicles: readonly Vehicle[];
  fleets: readonly Fleet[];
  policies: readonly Policy[];
  endorsements: readonly Endorsement[];
  members: readonly GroupMember[];
  opportunities: readonly Opportunity[];
  quotes: readonly Quote[];
  claims: readonly Claim[];
  motorTerms: readonly MotorPolicyTerms[];
  garages: readonly Garage[];
  claimSettings: readonly InsurerClaimSettings[];
  insurerMessages: readonly InsurerMessage[];
  renewals: readonly RenewalRecord[];
  appInvites: readonly AppInvite[];
  invoices: readonly PremiumInvoice[];
  payments: readonly Payment[];
  instalmentPlans: readonly InstalmentPlan[];
  paymentLinks: readonly PaymentLink[];
  expectedCommissions: readonly ExpectedCommission[];
  statements: readonly InsurerStatement[];
  messages: readonly BrokerMessage[];
  documents: readonly ClientDocument[];
  rating: BrokerRatingFacts;
}
