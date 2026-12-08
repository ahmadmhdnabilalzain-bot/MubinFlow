import { fils, type Fils } from "@payroll/engine";
import type {
  BankStatement, ExpectedItem, ExpectedTie, ReconData, ReconPeriod,
} from "../demo/data/recon-types";
import { totalOf } from "./model";
import type { PayComAdded } from "./state";

/**
 * The bank reconciliation follows the salary file (BK4). Once HR adds
 * commission, each person's salary credit and the file's control debit
 * carry it (BK3, file.ts), so what Payroll expects and what the
 * statement shows move together: the same pay, the same ties. The
 * statement is the Demo's own simulation of the bank's answer to the
 * file, so it is worked out from the same lines. Only the added
 * month is touched; the same object comes back when nothing is added.
 */
export function commissionRecon(base: ReconData, added: PayComAdded)
  : ReconData {
  const adds = new Map(added.lines.map((l) => [l.employeeId,
    BigInt(l.amount)]));
  const items = new Map<ReconPeriod, ExpectedItem[]>();
  const statements = new Map<ReconPeriod, BankStatement>();
  /** The commission each salary item carries, by its payment ref. */
  const laid = (p: ReconPeriod): Map<string, bigint> => new Map(
    base.expected(p).flatMap((x) => {
      const a = x.kind === "salary" && x.employeeId !== null
        ? adds.get(x.employeeId) : undefined;
      return a === undefined ? [] : [[x.ourRef, a] as const];
    }));
  const inFile = (p: ReconPeriod): bigint =>
    [...laid(p).values()].reduce((n, a) => n + a, 0n);
  const expected = (p: ReconPeriod): ExpectedItem[] => {
    if (p !== added.month) return base.expected(p);
    const hit = items.get(p);
    if (hit !== undefined) return hit;
    const by = laid(p);
    const all = inFile(p);
    const out = base.expected(p).map((x): ExpectedItem => {
      const a = by.get(x.ourRef);
      if (x.kind === "salary" && a !== undefined) {
        return { ...x, amount: fils(x.amount + a) };
      }
      return x.kind === "salary-file" ? { ...x,
        amount: fils(x.amount + all) } : x;
    });
    items.set(p, out);
    return out;
  };
  const statement = (p: ReconPeriod): BankStatement => {
    if (p !== added.month) return base.statement(p);
    const hit = statements.get(p);
    if (hit !== undefined) return hit;
    const s = base.statement(p);
    const by = laid(p);
    const file = base.expected(p).find((x) => x.kind === "salary-file");
    const all = inFile(p);
    let bal: bigint = s.opening;
    const lines = s.lines.map((l) => {
      const a = l.ourRef === null ? undefined : by.get(l.ourRef);
      const amount = a !== undefined && l.direction === "credit"
        ? fils(l.amount + a)
        : file !== undefined && l.direction === "debit" &&
          l.ourRef === file.ourRef ? fils(l.amount + all) : l.amount;
      if (!l.memo) bal += l.direction === "debit" ? -amount : amount;
      return { ...l, amount, balance: fils(bal) };
    });
    const out: BankStatement = { ...s, lines, closing: fils(bal) };
    statements.set(p, out);
    return out;
  };
  const tie = (p: ReconPeriod): ExpectedTie => {
    const t = base.tie(p);
    if (p !== added.month) return t;
    const net: Fils = fils(t.net + totalOf(added.lines));
    const file: Fils = fils(t.file + inFile(p));
    return { ...t, net, file, held: fils(net - file),
      expected: fils(t.expected + inFile(p)) };
  };
  return { ...base, expected, statement, tie,
    reconcile: (p, run) => base.reconcile(p, { ...run,
      expected: expected(p), statement: statement(p) }) };
}
