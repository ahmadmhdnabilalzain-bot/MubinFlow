import { registerContent } from "../content-registry";

/**
 * The broker's own papers in the expiry list (broker edition, DB8):
 * the licence the company keeps to trade as a broker, and its
 * professional indemnity cover. Both are company rows (no holder) and
 * read as "Trade licence" papers to the rest of the product; only the
 * words on the row are the broker's. FICTIONAL numbers, fixed relative
 * to the demo date (27 October 2026). The product states nothing about
 * who issues them or what any authority requires: it tracks the date
 * the company entered, so the renewal is not missed.
 *
 * Read in wpe-expiry.ts with `content("expiry.company", [])`.
 * Each row: [id, days from the demo date, masked number, kind word].
 */
export type BrokerPaper = readonly [string, number, string, string];

export const BROKER_PAPERS: readonly BrokerPaper[] = [
  ["lic-004", 52, "DEMO-BR-****31", "Broker licence"],
  ["lic-005", 71, "DEMO-PI-****58", "Professional indemnity cover"],
];

registerContent("broker", "expiry.company", BROKER_PAPERS);
