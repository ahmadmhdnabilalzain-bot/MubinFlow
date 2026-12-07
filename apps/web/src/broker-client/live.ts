import { claimsWithMotor, type MotorSlices } from "../broker-clients/motor";
import { claimsWithSteps, type MedSlice }
  from "../broker-medical-claims/state";
import type { BrokerBook } from "./source";

/**
 * The book with every claim's state read from the store that owns it:
 * medical claims through the medical step store, motor claims through
 * the motor claims store. What the client app shows is what staff see.
 * Pure: the same state gives the same book.
 */
export function withLiveClaims(book: BrokerBook,
  s: MotorSlices & MedSlice): BrokerBook {
  return { ...book, claims: claimsWithSteps(claimsWithMotor(book, s),
    { brokerMedical: s.brokerMedical }) };
}
