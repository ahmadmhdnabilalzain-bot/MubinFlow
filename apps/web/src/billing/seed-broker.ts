import type { BillClient, BillProject } from "./types";

/**
 * The insurance broker's names for the client work in seed.ts (broker
 * edition, DB8). Only the words change: the ids, hours, rates and
 * roles stay, so every count and figure behaves as the bank's does.
 * Every client carries "Demo"; all are fictional. No Arabic is written
 * (it is parked): the Arabic slot repeats the English.
 */
const bi = (en: string): BillClient["name"] => ({ en, ar: en });

export const BROKER_CLIENT_NAMES: Readonly<Record<string,
  BillClient["name"]>> = {
  "cl-gulf-harbour": bi("Gulf Harbour Demo Trading"),
  "cl-falcon-ridge": bi("Falcon Ridge Demo Holdings"),
  "cl-al-noor": bi("Al Noor Demo Logistics"),
};

export const BROKER_PROJECT_NAMES: Readonly<Record<string,
  BillProject["name"]>> = {
  "prj-credit-review": bi("Renewal review pack"),
  "prj-treasury-map": bi("Claims process map"),
  "prj-payments-recon": bi("Premium reconciliation support"),
  "prj-systems-support": bi("Policy system migration support"),
  "prj-compliance-check": bi("Client file and consent review"),
  "prj-branch-study": bi("Office footfall study"),
};
