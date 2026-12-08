/**
 * One-segment import path for the broker data set, so the web app's
 * import-boundary test (which allows `@payroll/demo-data/<one-name>`)
 * can read it: `@payroll/demo-data/broker-book`. The data is built in
 * ./broker/ (session F0b). The app's `buildBrokerBook` is the data set
 * with the seeded home policies added after it (./broker/home-seed.ts,
 * PL1); the data set's own builder, which the data tests read, is
 * untouched, so the pinned figures do not move.
 */
import { buildBrokerBook as buildBase } from "./broker/book";
import { withHomeSeeds } from "./broker/home-seed";
import type { BrokerBook } from "./broker/types";

export const buildBrokerBook = (): BrokerBook => withHomeSeeds(buildBase());
export { STAFF_SLOTS } from "./broker/reference";
export { addDays, diffDays } from "./broker/dates";
export { vatOf } from "./broker/util";
export * from "./broker/types";
