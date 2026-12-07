import { fils, mulDiv, type Fils } from "@payroll/engine";
import type { BrokerBook } from "../broker-quotes/source";
import type { Journey } from "./types";

/**
 * What the insurer is expected to pay the broker for a policy bought
 * online: the insurer's own motor rate on the net premium (before
 * VAT), whole fils, half up. The broker's income, never shown to the
 * client. Demo rates; nothing is received until a statement is.
 */
export function expectedCommission(book: Pick<BrokerBook, "insurers">,
  j: Journey): Fils {
  const rate = book.insurers.find((i) => i.id === j.choice?.insurerId)
    ?.commissionBps.motor ?? 0n;
  return fils(mulDiv(fils(BigInt(j.netFils)), rate, 10_000n,
    "HALF_UP"));
}
