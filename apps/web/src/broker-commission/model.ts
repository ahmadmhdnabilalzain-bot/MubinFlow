import { fils, type Fils } from "@payroll/engine";
import { invoiceLines, sharesLines, type JournalLine } from "./chart";
import { slotWord } from "../broker-links/text";
import {
  BROKER_STATEMENT_MONTH,
  canSignOff,
  reconcile,
  splitsFor,
  vatOf,
  type BankLine,
  type BankStatement,
  type BrokerBook,
  type ExpectedCommission,
  type ExpectedItem,
  type Insurer,
  type InsurerStatement,
  type Policy,
  type PremiumInvoice,
  type ReconPeriod,
  type ReconResult,
  type StaffSlot,
  type StatementLine,
  type StatementLineKind,
} from "./source";

/**
 * The pure model of the broker's commission module (W9a). What an
 * insurer owes the broker is read from the broker data set; the
 * insurer's own statement is checked against it through the shared
 * matching engine (`reconcile`, imported and never edited) by the
 * adapter below. No clock, no screen; money is whole fils.
 */

// ------------------------------------------------------------- words

export type ExceptionKind =
  "missing_policy" | "wrong_rate" | "clawback" | "not_in_book" | "duplicate";
export type ResolutionKind = "chase" | "dispute" | "accept" | "hold" |
  "refund" | "own";

export const LINE_WORD: Record<StatementLineKind, string> = {
  new_business: "New business", renewal: "Renewal",
  endorsement: "Endorsement", clawback: "Cancellation clawback",
};

export const EXCEPTION_WORD: Record<ExceptionKind, string> = {
  missing_policy: "Left off the statement", wrong_rate: "Wrong rate",
  clawback: "Clawback differs", not_in_book: "Not in our book",
  duplicate: "Repeated line",
};

export const RESOLUTION_WORD: Record<ResolutionKind, string> = {
  chase: "Asked the insurer to pay", dispute: "Disputed with the insurer",
  accept: "Accepted the insurer's figure", hold: "Held for a closer look",
  refund: "Overpayment to refund or carry forward",
  own: "Policy found: marked as ours after checking",
};

/** The button that takes each step. */
export const RESOLUTION_ACTION: Record<ResolutionKind, string> = {
  chase: "Ask the insurer to pay", dispute: "Dispute with the insurer",
  accept: "Accept their figure", hold: "Hold for a look",
  refund: "Refund or carry forward the overpayment",
  own: "Find the policy (mark as ours after checking)",
};

export { overpaid, stepPlan, stepsFor } from "./steps";

/** Lines of one statement as every page counts them: what the insurer
 * listed plus the lines we expected and it left off. */
export const lineCount = (c: { lines: readonly unknown[] }): number =>
  c.lines.length;

export const rateText = (bps: bigint): string =>
  `${(Number(bps) / 100).toFixed(2)}%`;

// -------------------------------------------------------- resolutions

export interface Stamp { by: string; role: string; on: string }
export interface Resolution extends Stamp { kind: ResolutionKind }
export type Resolutions = Readonly<Record<string, Resolution>>;

// ------------------------------------------------------------ checking

export interface BrokerException {
  id: string;
  kind: ExceptionKind;
  statementId: string;
  policyNo: string;
  policyId: string | null;
  expected: Fils;
  received: Fils;
  difference: Fils;
  title: string;
  why: string;
  /** The message to the insurer, drafted (Demo: nothing is sent). */
  draft: string;
  proposed: ResolutionKind;
  resolution: Resolution | null;
}

export type LineStatus = "matched" | ExceptionKind;

export interface CheckLine {
  key: string;
  policyNo: string;
  policyId: string | null;
  kind: StatementLineKind;
  expected: Fils | null;
  received: Fils | null;
  rateExpected: bigint | null;
  rateReceived: bigint | null;
  status: LineStatus;
  exceptionId: string | null;
  xcId: string | null;
}

export interface StatementCheck {
  statement: InsurerStatement;
  insurer: Insurer;
  result: ReconResult;
  lines: CheckLine[];
  exceptions: BrokerException[];
  /** What the insurer owes us on its month, from our records. */
  expected: Fils;
  /** What its statement says it paid (negative lines included). */
  received: Fils;
  /** Expected less received. */
  difference: Fils;
  open: number;
  /** Every exception resolved and the totals tie out. */
  signable: boolean;
}

const abs = (f: Fils): Fils => fils(f < 0n ? -f : f);

/** Statement line to the expected commission it answers. */
function pairLines(xs: readonly ExpectedCommission[],
  lines: readonly StatementLine[]): Map<string, ExpectedCommission> {
  const used = new Set<string>();
  const out = new Map<string, ExpectedCommission>();
  for (const l of lines) {
    const hit = xs.find((x) => !used.has(x.id) &&
      x.policyNo === l.policyNo && x.kind === l.kind);
    if (hit === undefined) continue;
    used.add(hit.id);
    out.set(l.id, hit);
  }
  return out;
}

/**
 * The adapter to the matching engine. An insurer's statement line is
 * read as a line the "bank" reports (a credit the insurer paid is a
 * positive amount, a clawback is a negative one) and an expected
 * commission as an item to find on it, matched by reference. The
 * engine's classes read: matched; matched with difference (wrong rate
 * or a clawback taken in full); on the payroll side only (the insurer
 * left a policy off); on the bank side only (a policy not in our book).
 */
export function engineInput(st: InsurerStatement,
  xs: readonly ExpectedCommission[], res: Resolutions): {
  input: Parameters<typeof reconcile>[0];
  paired: Map<string, ExpectedCommission>;
} {
  const paired = pairLines(xs, st.lines);
  const on = st.receivedOn;
  const lines: BankLine[] = st.lines.map((l) => ({
    id: l.id, date: on, valueDate: on, reference: l.id,
    narrative: `${l.policyNo} ${LINE_WORD[l.kind]}`,
    direction: l.commissionFils < 0n ? "credit" : "debit",
    amount: abs(l.commissionFils), balance: fils(0n), memo: false,
    iban: null, ourRef: paired.get(l.id)?.id ?? null, returnOf: null }));
  const expected: ExpectedItem[] = xs.map((x) => ({ id: x.id,
    kind: "expense", employeeId: null, name: x.policyNo, iban: null,
    ourRef: x.id, amount: x.expectedFils, due: `${x.month}-01`,
    source: LINE_WORD[x.kind] }));
  const statement: BankStatement = { period: st.month as ReconPeriod,
    fileName: `${st.id}.csv`, sizeKb: 0, account: "", from: `${st.month}-01`,
    to: on, opening: fils(0n), closing: st.totalFils, lines, pending: [] };
  const resolutions = Object.fromEntries(Object.entries(res).map(
    ([id, r]) => [id, { kind: "manual" as const, by: r.by, role: r.role,
      on: r.on }]));
  return { input: { expected, statement, resolutions, manual: {},
    rules: [] }, paired };
}

const PROPOSED: Record<ExceptionKind, ResolutionKind> = {
  missing_policy: "chase", wrong_rate: "dispute", clawback: "dispute",
  not_in_book: "hold", duplicate: "accept",
};

const MONTH_NAMES = ["January", "February", "March", "April", "May",
  "June", "July", "August", "September", "October", "November",
  "December"];

/** "2026-10" as "October 2026"; anything else as it came. */
function monthWords(ym: string): string {
  const [y, m] = ym.split("-");
  const name = MONTH_NAMES[Number(m) - 1];
  return name === undefined || y === undefined ? ym : `${name} ${y}`;
}

function wording(kind: ExceptionKind, insurer: Insurer, policyNo: string,
  month: string, rates: string): { title: string; why: string;
  draft: string } {
  const who = insurer.name;
  switch (kind) {
    case "missing_policy": return { title: `${policyNo}: not on the statement`,
      why: `${who} left this policy off its ${month} statement. Our ` +
        "records say commission is due on it.",
      draft: `Hello, policy ${policyNo} is missing from your ${month} ` +
        "commission statement. Please confirm its status and when the " +
        "commission will be paid." };
    case "wrong_rate": return { title: `${policyNo}: rate differs`,
      why: `${who} paid at a different rate than the rate on file ` +
        `(${rates}).`,
      draft: `Hello, on policy ${policyNo} your ${month} statement ` +
        `applies a different rate (${rates}). Please confirm the rate ` +
        "or correct the line." };
    case "clawback": return { title: `${policyNo}: clawback differs`,
      why: `${who} took back more commission than a cancellation ` +
        "pro rata gives back.",
      draft: `Hello, policy ${policyNo} was cancelled and your ${month} ` +
        "statement takes back the commission in full. Please confirm " +
        "why it is not pro rata for the days still in force." };
    case "not_in_book": return { title: `${policyNo}: not in our book`,
      why: `${who} paid commission on a policy number that is not in ` +
        "the broker's book.",
      draft: `Hello, your ${month} statement lists policy ${policyNo}, ` +
        "which we cannot find. Please tell us which client it is for." };
    case "duplicate": return { title: `${policyNo}: listed twice`,
      why: "The same line appears twice. Only the first is counted.",
      draft: `Hello, ${policyNo} is listed twice on your ${month} ` +
        "statement. Please confirm it was paid once." };
  }
}

/** Check one insurer statement against what we expect from it. */
export function checkStatement(book: BrokerBook, st: InsurerStatement,
  res: Resolutions): StatementCheck {
  const insurer = book.insurers.find((i) => i.id === st.insurerId)!;
  const xs = book.expectedCommissions.filter((x) =>
    x.insurerId === st.insurerId && x.month === st.month);
  const { input, paired } = engineInput(st, xs, res);
  const result = reconcile(input);
  const byLine = new Map(st.lines.map((l) => [l.id, l]));
  const kindOf = (klass: string, line: StatementLine | undefined)
    : ExceptionKind => klass === "payroll-only" ? "missing_policy"
    : klass === "bank-only" ? "not_in_book"
      : klass === "difference" ? (line?.kind === "clawback" ? "clawback"
        : "wrong_rate") : "duplicate";
  const exceptions: BrokerException[] = result.exceptions.map((e) => {
    const line = byLine.get(e.lineIds[0] ?? "");
    const x = e.itemId === null ? undefined
      : xs.find((y) => y.id === e.itemId);
    const kind = kindOf(e.klass, line);
    const policyNo = line?.policyNo ?? x?.policyNo ?? "";
    const rates = x !== undefined && line !== undefined
      ? `${rateText(line.rateBps)} on the statement against ` +
        `${rateText(x.rateBps)} on file` : "";
    const w = wording(kind, insurer, policyNo, monthWords(st.month), rates);
    const received = line === undefined ? fils(0n) : line.commissionFils;
    const mine = res[e.id];
    return { id: e.id, kind, statementId: st.id, policyNo,
      policyId: line?.policyId ?? x?.policyId ?? null,
      expected: x?.expectedFils ?? fils(0n), received,
      difference: fils((x?.expectedFils ?? 0n) - received), ...w,
      proposed: PROPOSED[kind], resolution: mine ?? null };
  });
  const lines: CheckLine[] = st.lines.map((l) => {
    const x = paired.get(l.id);
    const row = result.rows.find((r) => r.key === l.id);
    const ex = row?.exceptionId ?? null;
    const status: LineStatus = ex === null ? "matched"
      : exceptions.find((e) => e.id === ex)!.kind;
    return { key: l.id, policyNo: l.policyNo, policyId: l.policyId ?? null,
      kind: l.kind, expected: x?.expectedFils ?? null,
      received: l.commissionFils, rateExpected: x?.rateBps ?? null,
      rateReceived: l.rateBps, status, exceptionId: ex,
      xcId: x?.id ?? null };
  });
  for (const e of result.exceptions) {
    if (e.klass !== "payroll-only") continue;
    const x = xs.find((y) => y.id === e.itemId)!;
    lines.push({ key: e.id, policyNo: x.policyNo, policyId: x.policyId,
      kind: x.kind, expected: x.expectedFils, received: null,
      rateExpected: x.rateBps, rateReceived: null, status: "missing_policy",
      exceptionId: e.id, xcId: x.id });
  }
  return { statement: st, insurer, result, lines, exceptions,
    expected: result.totals.expected, received: result.totals.bank,
    difference: result.totals.difference, open: result.counts.open,
    signable: canSignOff(result) };
}

/** Every insurer's statement for the demo month, checked. */
export function checkAll(book: BrokerBook, res: Resolutions)
  : StatementCheck[] {
  return book.statements.filter((s) => s.month === BROKER_STATEMENT_MONTH)
    .map((s) => checkStatement(book, s, res));
}

export interface Totals {
  expected: Fils;
  received: Fils;
  difference: Fils;
  open: number;
  exceptions: number;
}

export function totalsOf(cs: readonly StatementCheck[]): Totals {
  const sum = (f: (c: StatementCheck) => bigint): Fils =>
    fils(cs.reduce((n, c) => n + f(c), 0n));
  return { expected: sum((c) => c.expected),
    received: sum((c) => c.received),
    difference: sum((c) => c.difference),
    open: cs.reduce((n, c) => n + c.open, 0),
    exceptions: cs.reduce((n, c) => n + c.exceptions.length, 0) };
}

// ------------------------------------------------------ expected rows

export interface ExpectedRow {
  x: ExpectedCommission;
  insurerName: string;
  /** What the statement paid on it; null when no statement covers it
   * or the insurer left it off. */
  received: Fils | null;
  status: LineStatus | "other_month";
}

/** Every expected commission with what the October statement paid. */
export function expectedRows(book: BrokerBook,
  cs: readonly StatementCheck[]): ExpectedRow[] {
  const byX = new Map<string, CheckLine>();
  for (const c of cs) {
    for (const l of c.lines) if (l.xcId !== null) byX.set(l.xcId, l);
  }
  return book.expectedCommissions.map((x) => {
    const l = byX.get(x.id);
    const insurerName = book.insurers.find((i) => i.id === x.insurerId)!
      .name;
    if (l === undefined) return { x, insurerName, received: null,
      status: "other_month" as const };
    return { x, insurerName, received: l.received, status: l.status };
  });
}

// -------------------------------------------------------------- splits

export type Payee = StaffSlot | "HOUSE";

export const PAYEE_WORD = (p: Payee): string => p === "HOUSE"
  ? "Agency (the remainder)" : p === "PB-01" ? "Principal broker"
    : p === "SM-01" ? "Sales team manager"
      : slotWord(p);

export interface ShareLine {
  key: string;
  policyNo: string;
  insurerId: string;
  kind: StatementLineKind;
  /** The commission the insurer paid on it. */
  commission: Fils;
  bps: number;
  share: Fils;
}

export interface PayeeStatement {
  payee: Payee;
  lines: ShareLine[];
  total: Fils;
}

/**
 * Producer statements for the month. Each line the insurer paid, on a
 * policy in the broker's book, is split into the producer, the account
 * handler and the agency (the remainder, so the shares add up to the
 * fils). A line on a policy the broker does not have is held: nobody
 * is paid from it.
 */
export function payeeStatements(book: BrokerBook,
  cs: readonly StatementCheck[]): PayeeStatement[] {
  const policy = new Map<string, Policy>(book.policies.map(
    (p) => [p.id, p]));
  const by = new Map<Payee, ShareLine[]>();
  for (const c of cs) {
    for (const l of c.lines) {
      if (l.received === null || l.policyId === null) continue;
      const p = policy.get(l.policyId);
      if (p === undefined) continue;
      for (const s of splitsFor(p, l.received)) {
        by.set(s.payee, [...(by.get(s.payee) ?? []), { key:
          `${l.key}:${s.payee}`, policyNo: l.policyNo,
        insurerId: c.insurer.id, kind: l.kind, commission: l.received,
        bps: s.bps, share: s.fils }]);
      }
    }
  }
  const order = (p: Payee): number => p === "HOUSE" ? 99
    : Number(p.slice(-2)) + (p.startsWith("PB") ? 0
      : p.startsWith("SM") ? 10 : p.startsWith("PR") ? 20 : 30);
  return [...by.entries()].sort((a, b) => order(a[0]) - order(b[0]))
    .map(([payee, lines]) => ({ payee, lines,
      total: fils(lines.reduce((n, l) => n + l.share, 0n)) }));
}

export interface SplitTie {
  /** What the insurers paid on the month's statements. */
  received: Fils;
  /** Paid on a policy that is not in the book: nobody is paid from it. */
  held: Fils;
  /** Paid on the broker's policies: the shares add to this. */
  inBook: Fils;
  /** The producers and handlers. */
  people: Fils;
  /** The agency's own share, the remainder. */
  house: Fils;
}

/** How the producer shares tie to the commission the insurers paid. */
export function splitTie(cs: readonly StatementCheck[],
  payees: readonly PayeeStatement[]): SplitTie {
  const received = fils(cs.reduce((n, c) => n + c.received, 0n));
  const inBook = inBookReceived(cs);
  const house = payees.find((p) => p.payee === "HOUSE")?.total ?? fils(0n);
  const people = fils(payees.filter((p) => p.payee !== "HOUSE")
    .reduce((n, p) => n + p.total, 0n));
  return { received, held: fils(received - inBook), inBook, people, house };
}

export interface SplitGap {
  /** Commission received less what the shares add up to. */
  gap: Fils;
  /** Of the gap, paid on a policy not in our book (nobody is paid). */
  held: Fils;
  /** Anything else in the gap; nil while every line has a share. */
  other: Fils;
}

/** Why the shares are lower than the commission received, from data. */
export const splitGap = (tie: SplitTie): SplitGap => {
  const gap = fils(tie.received - tie.people - tie.house);
  return { gap, held: tie.held, other: fils(gap - tie.held) };
};

/** What the insurers paid on policies in the book: the shares add to it. */
export function inBookReceived(cs: readonly StatementCheck[]): Fils {
  return fils(cs.flatMap((c) => c.lines).reduce((n, l) =>
    l.received !== null && l.policyId !== null ? n + l.received : n, 0n));
}

// ----------------------------------------------------------------- VAT

export interface BrokerageInvoice {
  no: string;
  insurer: Insurer;
  net: Fils;
  vat: Fils;
  total: Fils;
}

/** The broker's invoice to each insurer: commission earned, plus 5% VAT. */
export function brokerageInvoices(cs: readonly StatementCheck[])
  : BrokerageInvoice[] {
  return cs.map((c) => {
    const net = c.expected;
    const vat = vatOf(net);
    return { no: `BRK-${c.insurer.id.slice(4).toUpperCase()}-` +
      c.statement.month, insurer: c.insurer, net, vat,
    total: fils(net + vat) };
  });
}

export interface IncomeSummary {
  commissionNet: Fils;
  commissionVat: Fils;
  feeNet: Fils;
  feeVat: Fils;
  /** The fee invoices the fee income is made of (each has its page). */
  feeInvoices: readonly PremiumInvoice[];
  net: Fils;
  vat: Fils;
  total: Fils;
}

/** Brokerage income of the month: commission and the broker's fees. */
export function incomeSummary(book: BrokerBook,
  cs: readonly StatementCheck[]): IncomeSummary {
  const inv = brokerageInvoices(cs);
  const fees = book.invoices.filter((i) => i.kind === "broker_fee" &&
    i.status !== "credited" && i.status !== "refunded" &&
    i.issuedOn.slice(0, 7) === BROKER_STATEMENT_MONTH);
  const sum = (xs: readonly bigint[]): Fils =>
    fils(xs.reduce((n, x) => n + x, 0n));
  const commissionNet = sum(inv.map((i) => i.net));
  const commissionVat = sum(inv.map((i) => i.vat));
  const feeNet = sum(fees.map((i) => i.netFils));
  const feeVat = sum(fees.map((i) => i.vatFils));
  return { commissionNet, commissionVat, feeNet, feeVat,
    feeInvoices: fees,
    net: fils(commissionNet + feeNet), vat: fils(commissionVat + feeVat),
    total: fils(commissionNet + feeNet + commissionVat + feeVat) };
}

/**
 * The month's journal: each invoice to an insurer, each fee invoice to a
 * client (given as `fees`), then the producer shares. Its VAT lines add
 * up to the month's VAT.
 */
export function monthJournal(cs: readonly StatementCheck[],
  payees: readonly PayeeStatement[],
  fees: readonly PremiumInvoice[] = []): JournalLine[] {
  const shares = payees.filter((p) => p.payee !== "HOUSE")
    .reduce((n, p) => n + p.total, 0n);
  return [...brokerageInvoices(cs).flatMap((i) =>
    invoiceLines(i.no, i.net, i.vat)),
  ...fees.flatMap((f) => invoiceLines(f.invoiceNo, f.netFils, f.vatFils)),
  ...sharesLines("Producer and handler shares", fils(shares))];
}
