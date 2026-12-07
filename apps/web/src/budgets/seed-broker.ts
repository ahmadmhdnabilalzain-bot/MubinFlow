import { deptLabel } from "@payroll/demo-data/workforce";
import type { MonthlyLine } from "./seed";

/**
 * The insurance broker's budget lines (broker edition, DB8). A budget
 * line is keyed by the department's English NAME (what the ledger's
 * lines carry), so the broker's lines take the names its departments
 * have now, read when the budget is read: they follow whatever the
 * workforce calls "Retail and branches" or "Corporate banking" (Motor
 * sales, Medical accounts), never a copy that could drift. Accounts
 * and amounts are the bank's: only the cost-centre words change.
 */
const DEPT_OF: Readonly<Record<string, string>> = {
  "Executive office": "exec", "Retail and branches": "retail",
  "Corporate banking": "corp", Operations: "ops",
  "Credit and risk": "credit", Compliance: "compliance",
  Finance: "fin", "Human resources": "hr",
  "Information technology": "it",
};

/** `bank` with each department named as the active workforce names it
 * ("Company" and any unlisted name stay as they are). */
export function brokerMonthly(bank: readonly MonthlyLine[])
  : readonly MonthlyLine[] {
  return bank.map((line): MonthlyLine => {
    const key = DEPT_OF[line[0]];
    if (key === undefined) return line;
    const [, account, aed, month] = line;
    const name = deptLabel(key);
    return month === undefined ? [name, account, aed]
      : [name, account, aed, month];
  });
}
