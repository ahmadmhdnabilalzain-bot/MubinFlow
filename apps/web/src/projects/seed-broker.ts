import type { Project } from "./types";

/**
 * The insurance broker's names for the project work in seed.ts (broker
 * edition, DB8): the treasury process map is a claims process map, the
 * credit pack is a renewal review, and so on. Ids, owners, phases,
 * dates and hours stay as the bank's, so the counts agree. Fictional;
 * no Arabic is written (it is parked): the Arabic slot repeats the
 * English.
 */
const bi = (en: string): Project["name"] => ({ en, ar: en });

/** Project names, by project id (they also name the billing projects of
 * the same work, billing/seed-broker.ts). */
export const BROKER_PROJECT_NAMES: Readonly<Record<string,
  Project["name"]>> = {
  "pj-credit": bi("Renewal review pack"),
  "pj-treasury": bi("Claims process map"),
  "pj-payments": bi("Premium reconciliation support"),
  "pj-systems": bi("Policy system migration support"),
  "pj-policy": bi("Placement guidelines refresh"),
  "pj-compliance": bi("Client file and consent review"),
};

/** The task titles that name a bank thing, by task id; every other
 * title reads the same for a broker and is not listed. */
export const BROKER_TASK_TITLES: Readonly<Record<string, string>> = {
  "ptask-1": "Collect the client policy files",
  "ptask-8": "Interview the claims team",
  "ptask-24": "Guidelines review paper",
  "ptask-26": "Sample 25 client files",
};
