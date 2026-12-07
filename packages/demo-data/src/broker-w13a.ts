/**
 * One-level entry to the broker data the motor claims screens read
 * (W13a). The web app's boundary test allows `@payroll/demo-data/<one
 * name>` only, so the nested broker paths are re-exported here.
 */
export { buildBrokerBook } from "./broker/book";
export { addDays } from "./broker/dates";
export {
  GARAGE_SLOTS, garagesFor, MOTOR_GARAGES, samplePoliceReport,
} from "./broker/extra-W13a";
export type {
  GarageTier, MotorGarage, SamplePoliceReport,
} from "./broker/extra-W13a";
export type {
  BrokerBook, BrokerClient, Claim, ClaimStatus, Policy, Vehicle,
} from "./broker/types";
