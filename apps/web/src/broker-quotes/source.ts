import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import {
  MEDICAL_EXTRAS, MOTOR_EXTRAS,
} from "@payroll/demo-data/broker/extra-W12b";
import type { BrokerBook } from "@payroll/demo-data/broker/types";

/**
 * The broker data set, read by the quotation builder through this one
 * file (the boundaries test lists it). Built once from fixed seeds, so
 * the cache never depends on the story; the story is the store.
 */
export type {
  BrokerBook, BrokerClient, BrokerRatingFacts, Household, Insurer,
  MedicalPlan as FactsMedicalPlan, MotorRating as FactsMotorRating,
  Opportunity, Policy, Quote as FactsQuote, Vehicle, GroupMember,
  BrokerLine, Channel,
} from "@payroll/demo-data/broker/types";
export { BROKER_TODAY } from "@payroll/demo-data/broker/types";
export type { MedicalExtras, MotorExtras }
  from "@payroll/demo-data/broker/extra-W12b";
export { MEDICAL_EXTRAS, MOTOR_EXTRAS };

let cache: BrokerBook | null = null;

export function brokerBook(): BrokerBook {
  if (cache === null) cache = buildBrokerBook();
  return cache;
}
