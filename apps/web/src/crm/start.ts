import { BROKER_TEMPLATE_ID } from "../api/contract";
import { brokerBookIfBroker } from "../demo/data/adapter";
import { brokerSeedOf } from "./broker-seed";
import { CRM_INITIAL, type CrmState } from "./model";

/**
 * The CRM state a company starts from. The bank (and every company
 * that is not a broker) starts from CRM_INITIAL exactly as before. A
 * broker starts on its own template with its own opportunities, in the
 * state itself, so the bank's seed rows never reach it (world.ts).
 */
export function crmStart(): CrmState {
  const book = brokerBookIfBroker();
  if (book === null) return CRM_INITIAL;
  const seed = brokerSeedOf(book);
  return { ...CRM_INITIAL, sector: "broker", placements: [],
    settings: { templateId: BROKER_TEMPLATE_ID, edits: null },
    companies: [...seed.companies], contacts: [...seed.contacts],
    leads: [...seed.leads], opps: [...seed.opps],
    activities: [...seed.activities], quotes: [...seed.quotes],
    renewals: [...seed.renewals], attachments: [...seed.attachments],
    events: [...seed.events] };
}
