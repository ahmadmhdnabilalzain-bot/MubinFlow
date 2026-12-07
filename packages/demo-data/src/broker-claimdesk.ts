/**
 * The broker data the claims desk (W14) reads, under ONE import path.
 * The web app's boundary test allows `@payroll/demo-data/<one-word>`
 * only, so the nested broker files (`broker/book`, `broker/types`,
 * `broker/dates`) are re-exported here. No new data: F0b owns it.
 */
export { buildBrokerBook } from "./broker/book";
export { toDays, fromDays } from "./broker/dates";
export * from "./broker/types";
export { motorClaimsPastTarget } from "./broker/motor-claims";
export { claimMessages, messagesToFile } from "./broker/selectors";
