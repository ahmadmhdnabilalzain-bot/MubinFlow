import type { Stamp } from "../broker-commission/model";

/**
 * Producer commission added to the pay run (module `broker-paycom`).
 * HR adds the month's producer and account handler shares to the
 * October pay run in one step and can take it back. What was added is
 * kept as it stood on the day (one line per person, whole fils in a
 * safe integer), so the pay run, the payslips and the ledger all read
 * the same figures and a later change to a statement never moves a
 * run that already carries them. Append-only like the rest of the
 * store: who, their role and the demo's date; the undo is its own step.
 */
export type PaySlot = "PR-01" | "PR-02" | "PR-03" | "AH-01" | "AH-02";

export interface PayComLine {
  slot: PaySlot;
  /** The roster person the slot is held by (emp-0NN). */
  employeeId: string;
  /** Whole fils: the person's share of the month's commission. */
  amount: number;
  /** Lines of their statement the share is worked out from. */
  lines: number;
}

export interface PayComAdded extends Stamp {
  /** "2026-10". */
  month: string;
  lines: PayComLine[];
}

export interface BrokerPayComSlice {
  brokerPayCom: { added: PayComAdded | null };
}

export type BrokerPayComAction =
  | { type: "bpc-add"; month: string; lines: PayComLine[]; stamp: Stamp }
  | { type: "bpc-undo" };

export const BROKER_PAYCOM_INITIAL: BrokerPayComSlice =
  { brokerPayCom: { added: null } };

export function reduceBrokerPayCom<S extends BrokerPayComSlice>(s: S,
  a: BrokerPayComAction): S {
  switch (a.type) {
    case "bpc-add":
      // Once: a second add would pay the same shares twice.
      return s.brokerPayCom.added !== null || a.lines.length === 0 ? s
        : { ...s, brokerPayCom: { added: { ...a.stamp, month: a.month,
          lines: a.lines } } };
    case "bpc-undo":
      return s.brokerPayCom.added === null ? s
        : { ...s, brokerPayCom: { added: null } };
  }
}
