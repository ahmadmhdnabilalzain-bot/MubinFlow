/**
 * One-level entry to the broker data the motor claims screens read
 * (W13a). The web app's boundary test allows `@payroll/demo-data/<one
 * name>` only, so the nested broker paths are re-exported here.
 */
export { buildBrokerBook } from "./broker/book";
export { addDays } from "./broker/dates";
export { BROKER_NOW } from "./broker/types";
export {
  EXTRA_GARAGES, GARAGE_SLOTS, samplePoliceReport,
} from "./broker/extra-W13a";
export { claimMessages } from "./broker/selectors";
export type {
  BrokerBook, BrokerClient, Claim, ClaimPhoto, ClaimState, FaultSlip,
  Garage, InsurerMessage, MotorClaimState, MotorPolicyTerms, PhotoAngle,
  PoliceReportFacts, Policy, Vehicle,
} from "./broker/types";
