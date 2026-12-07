import type {
  CrmActivityKind,
  CrmQuoteLine,
  CrmRecordKind,
  CrmTemplate,
  CrmTemplateEdits,
  CrmValues,
} from "../api/contract";

/**
 * Every action of the CRM module (the reducer is state.ts). Each carries
 * `by` (a person id) and `on` (the demo clock's day, `YYYY-MM-DD`)
 * because a reducer never reads the clock. Ids are made in the reducer;
 * an input with `id: ""` is new. Wording of a decision: sign off,
 * decline (never "approved").
 */

export interface CompanyInput {
  id: string; name: string; nameAr: string; trn: string; city: string;
}
export interface ContactInput {
  id: string; name: string; title: string; companyId: string | null;
  email: string; phone: string;
}
export interface LeadInput {
  id: string; name: string; contactName: string; email: string;
  phone: string; source: string; offerType: string; values: CrmValues;
  note: string;
}
export interface OppInput {
  id: string; name: string; companyId: string | null;
  contactId: string | null; offerType: string; value: number;
  closeBy: string; values: CrmValues; note: string;
  termMonths: number | null;
}
export interface ActivityInput {
  type: string; kind: CrmActivityKind; subject: string; note: string;
  recordKind: CrmRecordKind; recordId: string; owner: string;
  due: string | null;
}
export interface QuoteInput {
  /** "" for a new quotation; otherwise saves the draft in place. */
  id: string; oppId: string; lines: Omit<CrmQuoteLine, "id">[];
  validUntil: string; note: string;
}

export type CrmCoreAction =
  // The template (Setup, "CRM templates").
  | { type: "crm-template-set"; id: string; by: string; on: string }
  | { type: "crm-template-edit"; edits: CrmTemplateEdits | null;
    by: string; on: string }
  | { type: "crm-template-add"; template: CrmTemplate; by: string;
    on: string }
  // Companies, contacts, leads.
  | { type: "crm-company-save"; company: CompanyInput; by: string;
    on: string }
  | { type: "crm-contact-save"; contact: ContactInput; by: string;
    on: string }
  | { type: "crm-lead-save"; lead: LeadInput; by: string; on: string }
  | { type: "crm-lead-state"; id: string;
    state: "working" | "qualified" | "disqualified"; reason: string;
    by: string; on: string }
  | { type: "crm-lead-convert"; id: string; oppName: string; value: number;
    closeBy: string; by: string; on: string }
  // Opportunities and the pipeline.
  | { type: "crm-opp-save"; opp: OppInput; by: string; on: string }
  | { type: "crm-opp-move"; id: string; stage: string; lostReason: string;
    by: string; on: string }
  // Activities, attachments, timeline notes.
  | { type: "crm-activity-add"; activity: ActivityInput; by: string;
    on: string }
  | { type: "crm-activity-done"; id: string; by: string; on: string }
  | { type: "crm-activity-reopen"; id: string; by: string; on: string }
  | { type: "crm-attach"; recordKind: CrmRecordKind; recordId: string;
    kind: string; name: string; by: string; on: string }
  | { type: "crm-detach"; id: string; by: string; on: string }
  | { type: "crm-note"; recordKind: CrmRecordKind; recordId: string;
    text: string; by: string; on: string }
  // Quotations.
  | { type: "crm-quote-save"; quote: QuoteInput; by: string; on: string }
  | { type: "crm-quote-submit"; id: string; by: string; on: string }
  | { type: "crm-quote-decide"; id: string; verdict: "sign-off" | "decline";
    reason: string; by: string; on: string }
  | { type: "crm-quote-takeback"; id: string; by: string; on: string }
  | { type: "crm-quote-send"; id: string; by: string; on: string }
  | { type: "crm-quote-answer"; id: string;
    verdict: "accepted" | "rejected"; by: string; on: string }
  | { type: "crm-quote-revise"; id: string; by: string; on: string }
  | { type: "crm-quote-convert"; id: string; by: string; on: string }
  | { type: "crm-nudge-send"; quoteId: string; by: string; on: string }
  // Renewals.
  | { type: "crm-renewal-start"; id: string; by: string; on: string }
  | { type: "crm-renewal-close"; id: string; verdict: "renewed" | "lost";
    by: string; on: string };

/** A client accepted a broker quotation (W12b): it joins the desk. */
export interface AcceptAction {
  type: "broker-desk-accept";
  /** The data set's opportunity id (opp-025), or null for a prospect. */
  oppId: string | null;
  /** The sales desk's own opportunity the quotation was made for (an
   * id such as opp-0001), when it is linked to one. It wins over
   * `oppId`. */
  crmOppId?: string | null | undefined;
  quoteId: string;
  clientName: string;
  offerType: string;
  offerLabel: string;
  insurerName: string;
  planName: string;
  /** Accepted option's premium with add-ons, before VAT, in fils. */
  premiumFils: number;
  feeFils: number;
  validUntil: string;
  by: string;
  on: string;
  /** The client id, when the client accepted in their own app: the
   * one desk step a client seat may take (and only for themselves). */
  viaClient?: string | undefined;
}
export interface UnacceptAction {
  type: "broker-desk-unaccept";
  oppId: string | null;
  crmOppId?: string | null | undefined;
  quoteId: string;
  by: string;
  on: string;
  viaClient?: string | undefined;
}

/** A panel quotation was made for an opportunity: it is linked, and
 * that is what lets the opportunity enter "Quote comparison". */
export interface LinkAction {
  type: "broker-desk-link";
  oppId: string;
  quoteId: string;
  by: string;
  on: string;
}

/** A follow-up task for a client's handler, from a cross-sell
 * suggestion. The client has a contact on the desk after it. */
export interface FollowUpAction {
  type: "broker-desk-follow-up";
  clientId: string;
  clientName: string;
  email: string;
  phone: string;
  /** The handler's staff slot (AH-01); the task goes to that person. */
  handler: string;
  subject: string;
  due: string;
  by: string;
  on: string;
}

/** A visitor of the public quote journey (broker edition, PF1): the
 * visitor becomes a lead with source "online-quote". A quote saved
 * but not paid also puts a follow-up on the handler. Idempotent by
 * `key` (the journey's id). */
export interface FunnelLeadAction {
  type: "broker-funnel-lead";
  key: string;
  name: string;
  phone: string;
  email: string;
  emirate: string;
  campaignId: string | null;
  /** The saved quote, when the visitor left without paying. */
  saved: { insurerName: string; premiumFils: number;
    followUpOn: string } | null;
  by: string;
  on: string;
}

/** The visitor paid: client, won opportunity, issued and paid
 * placement, and the handler's "check the documents" task, in one
 * step. Idempotent by `key`. */
export interface FunnelPaidAction {
  type: "broker-funnel-paid";
  key: string;
  clientId: string;
  name: string;
  phone: string;
  email: string;
  emirate: string;
  campaignId: string | null;
  insurerId: string;
  insurerName: string;
  planName: string;
  netFils: number;
  vatFils: number;
  policyNo: string;
  invoiceNo: string;
  certificateNo: string;
  /** The day the handler checks the documents by. */
  checkOn: string;
  by: string;
  on: string;
}

/** A visitor of the public health journey left their details: the
 * lead (source "online-quote") and a follow-up task. Idempotent by
 * `key` (a hash of the email). */
export interface HealthLeadAction {
  type: "broker-health-lead";
  key: string;
  name: string;
  email: string;
  phone: string;
  offerType: string;
  emirate: string;
  note: string;
  /** "campaign" for a campaign's personal link; default "online-quote". */
  source?: string;
  /** Who the story's tasks wait with (the sales team manager, who
   * gives the lead out); the lead and opportunity have no owner. */
  tasksTo?: string;
  by: string;
  on: string;
}

/** The visitor bought a health plan: the whole desk story in one step
 * (see broker-health.ts). Idempotent by `saleId`. */
export interface HealthSaleAction {
  type: "broker-health-sale";
  saleId: string;
  /** The lead's key (as in HealthLeadAction). */
  key: string;
  clientId: string;
  name: string;
  email: string;
  phone: string;
  offerType: string;
  emirate: string;
  note: string;
  insurerId: string;
  insurerName: string;
  planName: string;
  netFils: number;
  totalFils: number;
  /** A "yes" in the declaration: the insurer looks first. */
  review: boolean;
  /** As on HealthLeadAction. */
  source?: string;
  tasksTo?: string;
  by: string;
  on: string;
}

/** Binding and issue (broker edition): steps that compose the CRM's. */
export type IssueAction =
  | { type: "crm-broker-place"; oppId: string; insurerId: string;
    by: string; on: string }
  /** The insurer's reply (simulated): a step of its own. */
  | { type: "crm-broker-confirm"; id: string; by: string; on: string }
  | { type: "crm-broker-issue"; id: string; insurer: string; by: string;
    on: string }
  /** The premium is paid: W9b's paid-link event dispatches this too. */
  | { type: "crm-broker-paid"; id: string; by: string; on: string }
  | AcceptAction | UnacceptAction | LinkAction | FollowUpAction
  | FunnelLeadAction | FunnelPaidAction | HealthLeadAction
  | HealthSaleAction;


export type CrmAction = CrmCoreAction | IssueAction;

export const CRM_TYPES = ["crm-template-set", "crm-template-edit",
  "crm-template-add", "crm-company-save", "crm-contact-save",
  "crm-lead-save", "crm-lead-state", "crm-lead-convert", "crm-opp-save",
  "crm-opp-move", "crm-activity-add", "crm-activity-done",
  "crm-activity-reopen", "crm-attach", "crm-detach", "crm-note",
  "crm-quote-save", "crm-quote-submit", "crm-quote-decide",
  "crm-quote-takeback", "crm-quote-send", "crm-quote-answer",
  "crm-quote-revise", "crm-quote-convert", "crm-nudge-send",
  "crm-renewal-start", "crm-renewal-close", "crm-broker-place",
  "crm-broker-confirm", "crm-broker-issue", "crm-broker-paid",
  "broker-desk-accept", "broker-desk-unaccept", "broker-desk-link",
  "broker-desk-follow-up", "broker-funnel-lead", "broker-funnel-paid",
  "broker-health-lead", "broker-health-sale",
] as const;
