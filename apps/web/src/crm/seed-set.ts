import type {
  CrmActivity, CrmAttachment, CrmCompany, CrmContact, CrmEvent, CrmLead,
  CrmOpportunity, CrmQuote, CrmRenewal,
} from "../api/contract";
import type { CrmState } from "./model";
import {
  SEED_ACTIVITIES, SEED_ATTACHMENTS, SEED_COMPANIES, SEED_CONTACTS,
  SEED_EVENTS, SEED_LEADS, SEED_OPPS, SEED_QUOTES, SEED_RENEWALS,
} from "./seed";

/** The rows a company's CRM starts with (the world merges the demo's
 * own rows on top). One per company, so a broker never shows the
 * bank's clients and the bank's rows are exactly as they were. */
export interface CrmSeed {
  readonly companies: readonly CrmCompany[];
  readonly contacts: readonly CrmContact[];
  readonly leads: readonly CrmLead[];
  readonly opps: readonly CrmOpportunity[];
  readonly activities: readonly CrmActivity[];
  readonly quotes: readonly CrmQuote[];
  readonly renewals: readonly CrmRenewal[];
  readonly attachments: readonly CrmAttachment[];
  readonly events: readonly CrmEvent[];
}

export const BANK_SEED: CrmSeed = {
  companies: SEED_COMPANIES, contacts: SEED_CONTACTS, leads: SEED_LEADS,
  opps: SEED_OPPS, activities: SEED_ACTIVITIES, quotes: SEED_QUOTES,
  renewals: SEED_RENEWALS, attachments: SEED_ATTACHMENTS,
  events: SEED_EVENTS,
};

const NO_SEED: CrmSeed = { companies: [], contacts: [], leads: [],
  opps: [], activities: [], quotes: [], renewals: [], attachments: [],
  events: [] };

/** The rows a state starts from: the bank's seed, unless the state was
 * started from the broker's (its rows are then in the state itself). */
export const seedOf = (s: CrmState): CrmSeed =>
  s.sector === "broker" ? NO_SEED : BANK_SEED;
