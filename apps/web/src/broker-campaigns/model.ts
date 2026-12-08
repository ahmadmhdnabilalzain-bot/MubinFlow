import type { QuoteLine } from "../broker-funnel/link";

/**
 * The shapes of the broker's campaigns (module `broker-campaigns`):
 * plain data, no React and no clock. A campaign is a message with a
 * link sent to an audience; the journey that link opens reports back
 * as events. Money is whole fils in integers.
 */
export type Goal = "new-motor" | "new-health" | "renewals"
  | "cross-sell-medical" | "company-fleet" | "company-group-medical"
  | "company-property";

export const GOALS: readonly Goal[] = ["new-motor", "new-health",
  "renewals", "cross-sell-medical", "company-fleet",
  "company-group-medical", "company-property"];

export type CampaignChannel = "whatsapp" | "email" | "sms";
export const CHANNELS: readonly CampaignChannel[] = ["whatsapp", "email",
  "sms"];

export type PersonKind = "lead" | "contact" | "client";
export const KINDS: readonly PersonKind[] = ["lead", "contact", "client"];

/** Held-cover filter: any, holds a line, or does not hold it. */
export type Holding = "any" | "motor" | "medical" | "no-motor"
  | "no-medical";
export type Who = "any" | "people" | "companies";

export interface AudienceFilter {
  kinds: PersonKind[];
  holding: Holding;
  who: Who;
  /** "YYYY-MM" of the next renewal, or "" for any month. */
  renewalMonth: string;
  emirate: string;
  /** A roster id, or "" for any owner. */
  owner: string;
}

export const ANY_AUDIENCE: AudienceFilter = {
  kinds: ["lead", "contact", "client"], holding: "any", who: "any",
  renewalMonth: "", emirate: "", owner: "",
};

export type ConsentState = "given" | "withdrawn" | "none";

/** One lead, contact or client the broker may write to. */
export interface Person {
  /** "client:cli-001": kind and id, unique across the three lists. */
  key: string;
  id: string;
  kind: PersonKind;
  name: string;
  firstName: string;
  isCompany: boolean;
  emirate: string;
  /** A roster id: the handler or owner. */
  owner: string;
  holdsMotor: boolean;
  holdsMedical: boolean;
  /** "YYYY-MM" of the earliest end of cover held, or "". */
  renewalMonth: string;
  consent: ConsentState;
}

export interface Recipient {
  key: string;
  id: string;
  kind: PersonKind;
  name: string;
  /** The personal link token for this person, campaign and line. */
  token: string;
}

export interface CampaignRecord {
  id: string;
  name: string;
  goal: Goal;
  line: QuoteLine;
  channel: CampaignChannel;
  body: string;
  /** The demo's day it was sent. */
  sentOn: string;
  /** The seat that sent it, or "seed" for a past campaign. */
  by: string;
  filter: AudienceFilter;
  recipients: Recipient[];
  /** Left out because marketing consent was withdrawn. */
  withdrawn: number;
}

export type Step = "sent" | "opened" | "started" | "quotes" | "bought";
export const STEPS: readonly Step[] = ["sent", "opened", "started",
  "quotes", "bought"];

/** What the quote journey reports about one recipient. */
export interface CampaignEvent {
  id: string;
  /** The campaign the link came from, or null: the open link. */
  campaignId: string | null;
  leadId: string;
  line: QuoteLine;
  step: Exclude<Step, "sent">;
  at: string;
  /** Net premium of the sale, in whole fils (step "bought"). */
  premiumFils: number;
  /** Expected commission, in whole fils (step "bought"). */
  commissionFils: number;
}

/** A task for the handler: this person started but did not buy. */
export interface FollowUp {
  id: string;
  campaignId: string;
  personKey: string;
  name: string;
  /** The roster id of the handler who should call. */
  assignee: string;
  on: string;
  done: boolean;
}
