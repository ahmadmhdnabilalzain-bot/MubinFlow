import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import { factsOf } from "../home/broker/facts";
import { booksOfState } from "../broker-premiums/issued";
import { checkAll } from "../broker-commission/model";
import { renewalsWithin } from "../home/broker/model";
import type { DemoState } from "../demo/state";
import type { BrokerBook } from "./source";

/**
 * What a staff seat may ask about, worked out from the same figures as
 * the broker Home (home/broker/facts.ts), so the chat and the page
 * always agree. A seat without the right gets `null` for that part, and
 * the reply says so. Pure: the state in, the figures out.
 */
export interface OverdueRow { clientId: string; name: string;
  invoices: number; owed: Fils; daysLate: number }

export interface InsurerDiff { insurerId: string; name: string;
  open: number; differenceFils: Fils }

export interface RenewalRow { policyId: string; policyNo: string;
  clientId: string; client: string; end: string; daysLeft: number }

export interface StaffData {
  role: Role;
  /** Clients, renewals, quotations, claims: sales and account seats. */
  sales: boolean;
  /** Commission: the principal broker and back office. The premium
   * past-due list also opens for the HR seat (broker-premiums areas). */
  money: boolean;
  renewals: { d15: number; d30: number; d45: number };
  due: (days: number) => RenewalRow[];
  overdue: OverdueRow[] | null;
  claimsPastTarget: { motor: number; medical: number };
  commission: InsurerDiff[] | null;
  quotes: { forClient: number; pastDay: number; toPlace: number };
  messagesWaiting: number;
  toPlace: number;
}

const SALES: readonly Role[] = ["gm", "manager", "employee"];

export function staffData(book: BrokerBook, s: DemoState): StaffData {
  const f = factsOf(s);
  const sales = SALES.includes(s.role);
  const back = s.seatGrants.some((g) => g === "finance_officer" ||
    g === "accountant");
  const money = s.role === "gm" || back;
  const nameOf = (id: string): string =>
    book.clients.find((c) => c.id === id)?.name ?? id;
  const books = booksOfState(book, s);
  const rows = new Map<string, OverdueRow>();
  for (const x of books.pastDue) {
    const r = rows.get(x.clientId) ?? { clientId: x.clientId,
      name: nameOf(x.clientId), invoices: 0, owed: 0n as Fils,
      daysLate: 0 };
    rows.set(x.clientId, { ...r, invoices: r.invoices + 1,
      owed: (r.owed + x.owed) as Fils,
      daysLate: Math.max(r.daysLate, x.daysLate) });
  }
  const checks = checkAll(book, s.brokerComRes);
  return { role: s.role, sales, money, renewals: f.windows,
    due: (days) => renewalsWithin(book, days).map((r) => ({
      policyId: r.policy.id, policyNo: r.policy.policyNo,
      clientId: r.policy.clientId, client: nameOf(r.policy.clientId),
      end: r.policy.end, daysLeft: r.daysLeft })),
    overdue: sales || money || s.role === "hr" ? [...rows.values()]
      .sort((a, b) => (a.owed < b.owed ? 1 : -1)) : null,
    claimsPastTarget: { motor: f.motorLate, medical: f.medicalLate },
    commission: money ? checks.map((c) => ({ insurerId: c.insurer.id,
      name: c.insurer.name, open: c.open,
      differenceFils: c.difference })) : null,
    quotes: f.quotes, messagesWaiting: f.messagesMine,
    toPlace: f.quotes.toPlace };
}
