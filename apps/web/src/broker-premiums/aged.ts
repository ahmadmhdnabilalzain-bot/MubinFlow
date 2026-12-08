import { fils, type Fils } from "@payroll/engine";
import { diffDays } from "./source";
import type { Books } from "./world";

/**
 * Aged receivables for the broker: what clients still owe on the
 * premium invoices, the very rows of the premium book (`owed`), so the
 * total is the book's own "Outstanding" (cash flow by line). Pure: the
 * day is the data set's today, no clock. One more function gives the
 * bridge from that outstanding to account 1310 in the ledger.
 */
export const AGED = ["current", "d30", "d60", "d90", "over90"] as const;
export type Aged = (typeof AGED)[number];

/** Days past the invoice's due day: 0 or less is not yet due. */
export function agedBucket(daysPast: number): Aged {
  if (daysPast <= 0) return "current";
  if (daysPast <= 30) return "d30";
  if (daysPast <= 60) return "d60";
  if (daysPast <= 90) return "d90";
  return "over90";
}

export interface AgedClient {
  clientId: string;
  by: Record<Aged, Fils>;
  total: Fils;
  /** Invoices with something owed. */
  count: number;
}

const zero = (): Record<Aged, Fils> =>
  ({ current: fils(0n), d30: fils(0n), d60: fils(0n), d90: fils(0n),
    over90: fils(0n) });

export interface AgedPremium {
  rows: readonly AgedClient[];
  by: Record<Aged, Fils>;
  total: Fils;
  count: number;
}

/** One row per client with premium owed, largest balance first. */
export function agedPremium(b: Books): AgedPremium {
  const per = new Map<string, AgedClient>();
  const by = zero();
  let total = 0n;
  let count = 0;
  for (const v of b.invoices) {
    if (v.credit || v.owed <= 0n) continue;
    const k = agedBucket(diffDays(v.inv.dueOn, b.book.today));
    const row = per.get(v.inv.clientId) ??
      { clientId: v.inv.clientId, by: zero(), total: fils(0n), count: 0 };
    row.by[k] = fils(row.by[k] + v.owed);
    row.total = fils(row.total + v.owed);
    row.count += 1;
    per.set(v.inv.clientId, row);
    by[k] = fils(by[k] + v.owed);
    total += v.owed;
    count += 1;
  }
  const rows = [...per.values()].sort((a, c) =>
    a.total === c.total ? a.clientId.localeCompare(c.clientId)
      : a.total < c.total ? 1 : -1);
  return { rows, by, total: fils(total), count };
}

/** The slice of a ledger journal the bridge reads. */
export interface BridgeJournal {
  source: string;
  lines: readonly { account: string; debit: bigint; credit: bigint }[];
}

export interface Bridge {
  /** The premium book's outstanding (the aging total). */
  outstanding: Fils;
  /** Credit notes (cancellations and deleted members), taken off. */
  credits: Fils;
  /** Commission and VAT invoiced to insurers, not yet paid. */
  commission: Fils;
  /** The opening balance of the old sales ledger (Demo clients). */
  opening: Fils;
  /** Anything else the ledger holds in 1310 (normally nothing). */
  other: Fils;
  /** Account 1310 as the ledger holds it. */
  ledger: Fils;
}

const net1310 = (js: readonly BridgeJournal[], src: string): bigint =>
  js.filter((j) => j.source === src).reduce((n, j) => n +
    j.lines.filter((l) => l.account === "1310")
      .reduce((m, l) => m + l.debit - l.credit, 0n), 0n);

/** From the premium book's outstanding to 1310, every step named. */
export function bridgeOf(outstanding: Fils, js: readonly BridgeJournal[])
  : Bridge {
  const ledger = js.reduce((n, j) => n + j.lines
    .filter((l) => l.account === "1310")
    .reduce((m, l) => m + l.debit - l.credit, 0n), 0n);
  const credits = net1310(js, "broker-credit");
  const commission = net1310(js, "broker-commission") +
    net1310(js, "broker-commission-received");
  const opening = net1310(js, "opening");
  const other = ledger - outstanding - credits - commission - opening;
  return { outstanding, credits: fils(credits), commission:
    fils(commission), opening: fils(opening), other: fils(other),
  ledger: fils(ledger) };
}
