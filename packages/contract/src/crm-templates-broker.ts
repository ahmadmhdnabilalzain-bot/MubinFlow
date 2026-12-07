import type { CrmTemplate } from "./crm";

/**
 * The CRM template of the insurance broker edition (W3). It is NOT in
 * `CRM_TEMPLATES` (the four the bank's Setup page lists, pinned by the
 * bank's tests): the web app adds it to the list only for a broker
 * company. Arabic is parked by the owner, so every Arabic label repeats
 * its English (the schema asks for both); a native review fills it in.
 * A broker places a client's risk with insurers and earns commission;
 * it does not carry the risk. Fictional wording, no authority named.
 */

type W = { en: string; ar: string };
/** English only for now: the Arabic side repeats it (Arabic is parked). */
const w = (en: string): W => ({ en, ar: en });
const AED = 100;

type S = CrmTemplate["stages"][number];
const st = (id: string, en: string, probability: number,
  kind: S["kind"], requiredAttachments: string[] = [],
  requiredFields: string[] = []): S => ({
  id, label: w(en), probability, kind, requiredAttachments,
  requiredFields,
});
const list = (rows: [string, string][]) =>
  rows.map(([id, en]) => ({ id, label: w(en) }));
const offer = (id: string, en: string, unit: string) => ({
  id, label: w(en), unit: w(unit), termMonths: 12 as const,
});
const act = (id: string, en: string,
  kind: "call" | "meeting" | "task" | "note") => ({
  id, label: w(en), kind,
});

const broker: CrmTemplate = {
  id: "broker-insurance", version: 1,
  name: w("Insurance broker pipeline"),
  description: w("A broker's leads, risk assessment, insurer submission, " +
    "quote comparison, binding and issue, with yearly renewals."),
  vocabulary: {
    lead: w("Lead"), leads: w("Leads"), opportunity: w("Opportunity"),
    opportunities: w("Opportunities"), offer: w("Cover"),
    quote: w("Quotation"), quotes: w("Quotations"),
    renewal: w("Renewal"), renewals: w("Renewals"),
    customer: w("Client"),
  },
  stages: [
    st("lead-intake", "Lead intake", 10, "open"),
    st("risk-assessment", "Risk assessment", 25, "open"),
    st("insurer-submission", "Insurer submission", 45, "open",
      ["proposal-form"]),
    st("quote-comparison", "Quote comparison", 65, "open"),
    st("binding", "Binding", 85, "open", ["client-acceptance"]),
    st("issued", "Issued", 100, "won", [], ["policy-number"]),
    st("lost", "Lost", 0, "lost"),
  ],
  fields: [
    { key: "policy-number", label: w("Policy number"), type: "text",
      required: false, appliesTo: "opportunity", options: [] },
    { key: "insurer", label: w("Placed with"), type: "text",
      required: false, appliesTo: "opportunity", options: [] },
    { key: "emirate", label: w("Emirate"), type: "choice",
      required: false, appliesTo: "both",
      options: [{ value: "dubai", label: w("Dubai") },
        { value: "abu-dhabi", label: w("Abu Dhabi") },
        { value: "sharjah", label: w("Sharjah") }] },
  ],
  offerTypes: [
    offer("motor-comprehensive", "Motor comprehensive", "policy"),
    offer("motor-third-party", "Motor third party", "policy"),
    offer("medical-individual", "Individual medical", "policy"),
    offer("medical-family", "Family medical", "policy"),
    offer("medical-group", "Group medical", "policy"),
  ],
  attachmentKinds: list([
    ["proposal-form", "Proposal form"],
    ["client-acceptance", "Client acceptance"],
    ["policy-schedule", "Policy schedule"],
    ["certificate", "Insurance certificate"],
    ["registration-card", "Vehicle registration card"],
    ["emirates-id", "Emirates ID copy"],
  ]),
  leadSources: list([
    ["referral", "Referral"], ["website", "Website"],
    ["walk-in", "Walk-in"], ["campaign", "Campaign"],
    ["partner", "Partner"], ["renewal-inbound", "Renewal enquiry"],
    ["cold-call", "Cold call"],
  ]),
  lostReasons: list([
    ["price", "Premium too high"],
    ["other-broker", "Went to another broker"],
    ["no-response", "No response"],
    ["cover-ended", "Cover no longer needed"],
  ]),
  activityTypes: [
    act("call", "Call", "call"), act("meeting", "Meeting", "meeting"),
    act("follow-up", "Follow-up", "task"), act("note", "Note", "note"),
    act("insurer-chase", "Chase the insurer", "task"),
  ],
  renewal: { enabled: true, termMonths: 12, remindDaysBefore: 45,
    ownerRole: "account_owner", attachKinds: ["policy-schedule"],
    renewalStage: "" },
  nudge: { enabled: true, afterDays: 3, everyDays: 4, max: 3 },
  quote: { validityDays: 30, vatPercent: 5, sendRequires: [],
    tiers: [
      { minTotal: 50_000 * AED, role: "sales_manager" },
      { minTotal: 250_000 * AED, role: "gm" },
    ] },
};

/** Shipped for the broker sector only; see `crm/templates.ts`. */
export const CRM_BROKER_TEMPLATES: readonly CrmTemplate[] = [broker];
export const BROKER_TEMPLATE_ID = "broker-insurance";
