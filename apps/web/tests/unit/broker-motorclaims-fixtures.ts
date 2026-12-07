import {
  buildBrokerBook, claimablePolicies, link,
} from "../../src/broker-motorclaims/source";

const BOOK = buildBrokerBook();

/** The broker data set and a finder, built once per test file. */
export function book() {
  return { ...BOOK,
    linked: (policyId: string) => link(BOOK, policyId, null)! };
}

/** A live comprehensive motor policy of the data set. */
export function motorPolicy() {
  const p = claimablePolicies(BOOK)[0];
  if (p === undefined) throw new Error("no motor policy in the data set");
  return p;
}
