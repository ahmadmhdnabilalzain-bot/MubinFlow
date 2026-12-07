import { fils, type Fils } from "@payroll/engine";
import type { OtherPosting } from "../ledger/derive";
import { CASH, isBroker, PAYABLES }
  from "../broker-premiums/postings";
import { insurerOf, type Remittance } from "./model";

/**
 * The ledger journal of a RELEASED remittance, in the ledger's own
 * chart, stable id `broker:remit:<id>`, balanced to the fil:
 *   Dr 2010 premium payable to the insurer   collected
 *   Cr 1010 bank                              collected
 * The premium is remitted in full. The insurer pays the broker's
 * commission on its own statement (CM1/BO1, which earns it in 4010 and
 * 2310 and settles it in 1310), so a remittance never posts commission
 * income or VAT. A remittance whose credits exceed its receipts has a
 * negative amount: the sides swap, the journal still balances.
 * Preparing posts nothing; the hook returns [] unless the tenant is a
 * broker.
 */
type Line = OtherPosting["lines"][number];

/** One line from a credit-positive amount: a negative one swaps sides. */
const side = (account: string, creditPositive: Fils | bigint): Line =>
  creditPositive >= 0n
    ? { account, debit: 0n, credit: creditPositive }
    : { account, debit: -creditPositive, credit: 0n };

export function remittanceLines(r: Pick<Remittance, "collected">): Line[] {
  return [side(PAYABLES, fils(-r.collected)), side(CASH, r.collected)]
    .filter((l) => l.debit !== 0n || l.credit !== 0n);
}

export function remittancePostings(rs: readonly Remittance[]):
  OtherPosting[] {
  return rs.filter((r) => r.releasedBy !== null && r.releasedOn !== null)
    .map((r) => ({ id: `broker:remit:${r.id}`, date: r.releasedOn ?? "",
      by: "Broker back office", source: "broker-remittance",
      detail: `Premium remitted to ${insurerOf(r.insurerId)?.name ??
        r.insurerId}, ${r.no} (Demo payment file)`,
      lines: remittanceLines(r) }));
}

export function remitHook(s: { bkRemit: { list: readonly Remittance[] } }):
  readonly OtherPosting[] {
  return isBroker() ? remittancePostings(s.bkRemit.list) : [];
}
