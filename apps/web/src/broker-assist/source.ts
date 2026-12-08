/**
 * The only file of this module that reads the broker data package (the
 * boundaries test lists it). Everything else imports the book, its
 * selectors and its types from here.
 */
export { diffDays } from "@payroll/demo-data/broker/dates";
export type {
  BrokerBook, BrokerClient, BrokerLine, Claim, CoverLine, Emirate,
  GroupMember,
  NetworkTier, Policy, Quote, Vehicle,
} from "@payroll/demo-data/broker/types";
export { IN_FORCE } from "@payroll/demo-data/broker/types";
export type { Specialty } from "@payroll/demo-data/broker/extra-w15b";
