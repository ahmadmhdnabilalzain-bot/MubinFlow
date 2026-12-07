import {
  buildBrokerBook, isMotor, link,
} from "../../src/broker-motorclaims/source";

const BOOK = buildBrokerBook();

/** The broker data set and a few finders, built once per test file. */
export function book() {
  return { ...BOOK,
    linked: (policyId: string) => link(BOOK, policyId, null)! };
}

/** A live motor comprehensive policy of the data set. */
export function motorPolicy() {
  const p = BOOK.policies.find((x) => isMotor(x) && x.status === "live"
    && x.kind === "motor_comprehensive" && x.vehicleIds.length === 1);
  if (p === undefined) throw new Error("no motor policy in the data set");
  return p;
}
