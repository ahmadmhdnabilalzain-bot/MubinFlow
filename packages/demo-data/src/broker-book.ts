/**
 * One-segment import path for the broker data set, so the web app's
 * import-boundary test (which allows `@payroll/demo-data/<one-name>`)
 * can read it: `@payroll/demo-data/broker-book`. A re-export only; the
 * data is built in ./broker/ (session F0b).
 */
export { buildBrokerBook } from "./broker/book";
export { STAFF_SLOTS } from "./broker/reference";
export { clientBalance } from "./broker/selectors";
export type { DueItem } from "./broker/selectors";
export * from "./broker/types";
