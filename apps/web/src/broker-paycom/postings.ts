import { fils } from "@payroll/engine";
import { PAYCOM_JOURNAL_PREFIX, type OtherPosting }
  from "../ledger/derive";
import { tenantConfig } from "../tenant/tenant";
import { totalOf } from "./model";
import type { BrokerPayComSlice } from "./state";

/**
 * Commission in pay, in the ledger. BO1 already books the producer and
 * handler shares as cost when an insurer's statement is in: Dr 6420
 * agent fees, Cr 2020 accrued expenses (broker-commission/postings.ts).
 * That is the one cost posting. The pay run does NOT post it again: when
 * HR adds the commission to the October run, this journal CLEARS the
 * accrual and moves it to what the pay file owes the people:
 *
 *   Dr 2020 accrued expenses   (the shares owed to producers and handlers)
 *   Cr 2110 salaries payable, pay file
 *
 * so the expense stays on 6420 once, from the statements, and the pay
 * run's own journal (salary cost) is not touched. Taking the commission
 * back removes this journal and the accrual stands again. The hook
 * returns NOTHING unless the tenant is a broker and commission is added.
 */
const BY = "Broker back office";
const OWED = "2020";
const PAYABLE = "2110";

export function payComPostings(s: BrokerPayComSlice): OtherPosting[] {
  const a = s.brokerPayCom?.added ?? null;
  if (a === null) return [];
  const sum = totalOf(a.lines);
  return [{ id: `${PAYCOM_JOURNAL_PREFIX}${a.month}`, date: a.on, by: BY,
    source: "broker-shares",
    detail: "Producer and handler shares taken into the October pay " +
      "run: the accrual is cleared, not booked again",
    lines: [{ account: OWED, debit: sum, credit: fils(0n) },
      { account: PAYABLE, debit: fils(0n), credit: sum }] }];
}

/** The ledger's hook: [] unless the tenant is a broker. */
export function brokerPayComHook(s: BrokerPayComSlice)
  : readonly OtherPosting[] {
  return tenantConfig().sector.profile === "broker" ? payComPostings(s)
    : [];
}
