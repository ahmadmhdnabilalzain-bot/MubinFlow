import { fils, type Fils } from "@payroll/engine";
import { diffDays } from "./dates";
import type {
  BrokerBook, BrokerClient, BrokerLine, CoverLine, BrokerMessage, Claim,
  ClientDocument, ConsentPurpose, ConsentRecord, CommissionLine,
  GroupMember, Household, InsurerMessage, IsoDate, Policy,
  PremiumInvoice, RenewalState,
  StatementMismatch, Vehicle,
} from "./types";
import { BROKER_STATEMENT_MONTH, IN_FORCE } from "./types";
import { sum } from "./util";

/**
 * Pure selectors over `BrokerBook`. None reads a clock: "today" is
 * `book.today` unless a caller passes another day.
 */

const isLive = (p: Policy): boolean => IN_FORCE.includes(p.status);
const isMotor = (p: Policy): boolean => p.kind.startsWith("motor");
const isMedical = (p: Policy): boolean => p.kind.startsWith("medical");
const isHome = (p: Policy): boolean => p.kind === "home";
const byDate = <T>(key: (x: T) => string) =>
  (a: T, b: T): number => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);

// ------------------------------------------------------ balance, past due

export interface DueItem {
  invoiceId: string;
  invoiceNo: string;
  /** The instalment number, when the invoice is paid in instalments. */
  instalment?: number;
  dueOn: IsoDate;
  amountFils: Fils;
  daysOverdue: number;
}

export interface PastDue {
  clientId: string;
  totalFils: Fils;
  items: DueItem[];
}

const paidOn = (book: BrokerBook, invoiceId: string): Fils =>
  sum(book.payments.filter((p) => p.invoiceId === invoiceId)
    .map((p) => p.amountFils));

/** What is still owed on one invoice, split into dated items. */
function owedItems(book: BrokerBook, i: PremiumInvoice, today: IsoDate)
  : DueItem[] {
  if (i.status === "paid" || i.status === "credited"
    || i.status === "refunded" || i.totalFils <= 0n) return [];
  const plan = book.instalmentPlans.find((p) => p.invoiceId === i.id);
  const mk = (dueOn: IsoDate, amount: Fils, n?: number): DueItem => ({
    invoiceId: i.id, invoiceNo: i.invoiceNo,
    ...(n ? { instalment: n } : {}), dueOn, amountFils: amount,
    daysOverdue: Math.max(0, diffDays(dueOn, today)) });
  if (plan) {
    return plan.instalments.filter((x) => !x.paymentId)
      .map((x) => mk(x.dueOn, x.amountFils, x.n));
  }
  return [mk(i.dueOn, fils(i.totalFils - paidOn(book, i.id)))];
}

/** Money a client still owes (due or not yet due), and what is late. */
export function clientBalance(book: BrokerBook, clientId: string,
  today: IsoDate = book.today): { outstandingFils: Fils; pastDueFils: Fils;
  items: DueItem[] } {
  const items = book.invoices.filter((i) => i.clientId === clientId)
    .flatMap((i) => owedItems(book, i, today));
  const late = items.filter((x) => x.dueOn < today);
  return { outstandingFils: sum(items.map((x) => x.amountFils)),
    pastDueFils: sum(late.map((x) => x.amountFils)),
    items: items.sort(byDate((x) => x.dueOn)) };
}

/** Clients with money past due, biggest first. */
export function pastDueByClient(book: BrokerBook,
  today: IsoDate = book.today): PastDue[] {
  const out: PastDue[] = [];
  for (const c of book.clients) {
    const items = clientBalance(book, c.id, today).items
      .filter((x) => x.dueOn < today);
    if (items.length) {
      out.push({ clientId: c.id,
        totalFils: sum(items.map((x) => x.amountFils)), items });
    }
  }
  return out.sort((a, b) => (a.totalFils < b.totalFils ? 1
    : a.totalFils > b.totalFils ? -1 : a.clientId < b.clientId ? -1 : 1));
}

// ------------------------------------------------------------- profile

export interface ClientProfile {
  client: BrokerClient;
  household?: { household: Household; people: BrokerClient[];
    dependants: BrokerClient[]; beneficiaries: BrokerClient[] };
  company?: { members: GroupMember[]; fleetVehicles: Vehicle[] };
  policies: Policy[];
  vehicles: Vehicle[];
  claims: Claim[];
  /** Newest first. */
  messages: BrokerMessage[];
  /** The answer in force for each purpose. */
  consents: Record<ConsentPurpose, ConsentRecord | undefined>;
  consentHistory: ConsentRecord[];
  documents: ClientDocument[];
  balance: ReturnType<typeof clientBalance>;
  crossSell: CrossSellGap[];
}

export const latestConsents = (all: readonly ConsentRecord[],
  clientId: string): ClientProfile["consents"] => {
  const mine = all.filter((c) => c.clientId === clientId)
    .sort(byDate((c) => c.at));
  const out = {} as ClientProfile["consents"];
  for (const p of ["marketing", "call_recording", "data_sharing"] as
    ConsentPurpose[]) {
    out[p] = [...mine].reverse().find((c) => c.purpose === p);
  }
  return out;
};

export function clientProfile(book: BrokerBook, clientId: string)
  : ClientProfile | undefined {
  const client = book.clients.find((c) => c.id === clientId);
  if (!client) return undefined;
  const hh = client.householdId
    ? book.households.find((h) => h.id === client.householdId) : undefined;
  const people = hh ? book.clients.filter((c) => c.householdId === hh.id)
    : [];
  const profile: ClientProfile = { client,
    policies: book.policies.filter((p) => p.clientId === clientId
      || p.coveredClientIds.includes(clientId)),
    vehicles: book.vehicles.filter((v) => v.ownerId === clientId),
    claims: book.claims.filter((c) => c.clientId === clientId),
    messages: book.messages.filter((m) => m.clientId === clientId)
      .sort(byDate((m) => m.at)).reverse(),
    consents: latestConsents(book.consents, clientId),
    consentHistory: book.consents.filter((c) => c.clientId === clientId),
    documents: book.documents.filter((d) => d.clientId === clientId),
    balance: clientBalance(book, clientId),
    crossSell: crossSellGaps(book).filter((g) => g.clientId === clientId),
    ...(hh ? { household: { household: hh, people,
      dependants: people.filter((p) => p.dependantOfId),
      beneficiaries: people.filter((p) => p.isBeneficiary) } } : {}) };
  if (client.kind === "company") {
    profile.company = {
      members: book.members.filter((m) => m.companyId === clientId),
      fleetVehicles: book.vehicles.filter((v) => v.ownerId === clientId) };
  }
  return profile;
}

// ------------------------------------------------------------- renewals

export interface RenewalDue {
  policy: Policy;
  daysLeft: number;
  /** Where the renewal stands (BROKER-STATES.md); none beyond 45 days. */
  state?: RenewalState;
}

/** Live policies ending within `days` days (today included), soonest
 * first. */
export function renewalsDue(book: BrokerBook, days: number,
  today: IsoDate = book.today): RenewalDue[] {
  return book.policies.filter((p) => isLive(p)
    && diffDays(today, p.end) >= 0 && diffDays(today, p.end) <= days)
    .map((policy) => {
      const rec = book.renewals.find((r) => r.policyId === policy.id);
      return { policy, daysLeft: diffDays(today, policy.end),
        ...(rec ? { state: rec.state } : {}) };
    }).sort((a, b) => a.daysLeft - b.daysLeft
      || (a.policy.id < b.policy.id ? -1 : 1));
}

/** Policies whose end date has passed without a renewal. */
export const lapsedPolicies = (book: BrokerBook): Policy[] =>
  book.policies.filter((p) => p.status === "lapsed")
    .sort(byDate((p) => p.end));

// ------------------------------------------------------------ cross-sell

export interface CrossSellGap {
  clientId: string;
  gap: "needs_medical" | "needs_motor";
  /** The cover the client already has. */
  policyIds: string[];
}

/** Motor without medical, and medical without motor. Medical cover is
 * held or covered; motor is held. Companies compare fleet and group. */
export function crossSellGaps(book: BrokerBook): CrossSellGap[] {
  const out: CrossSellGap[] = [];
  const live = book.policies.filter(isLive);
  for (const c of book.clients) {
    const motor = live.filter((p) => isMotor(p) && p.clientId === c.id);
    const med = live.filter((p) => isMedical(p)
      && (p.clientId === c.id || p.coveredClientIds.includes(c.id)));
    if (motor.length && !med.length) {
      out.push({ clientId: c.id, gap: "needs_medical",
        policyIds: motor.map((p) => p.id) });
    } else if (med.length && !motor.length && c.kind === "individual"
      && (c.relation === undefined || c.relation === "head"
        || c.relation === "spouse")) {
      out.push({ clientId: c.id, gap: "needs_motor",
        policyIds: med.map((p) => p.id) });
    }
  }
  return out;
}

// ---------------------------------------------------------- commissions

export interface StatementReconciliation {
  insurerId: string;
  month: string;
  expectedFils: Fils;
  receivedFils: Fils;
  differenceFils: Fils;
  matchedLines: number;
  mismatches: StatementMismatch[];
}

export function reconcileStatement(book: BrokerBook, insurerId: string,
  month: string = BROKER_STATEMENT_MONTH): StatementReconciliation {
  const st = book.statements.find((s) => s.insurerId === insurerId
    && s.month === month);
  const exp = book.expectedCommissions.filter((x) =>
    x.insurerId === insurerId && x.month === month);
  const lines = st?.lines ?? [];
  const mismatches: StatementMismatch[] = [];
  const key = (no: string, kind: string, end?: string): string =>
    `${no}|${kind}|${end ?? ""}`;
  const lineBy = new Map(lines.map((l) =>
    [key(l.policyNo, l.kind, l.endorsementId), l]));
  const expBy = new Map(exp.map((x) =>
    [key(x.policyNo, x.kind, x.endorsementId), x]));
  let matched = 0;
  for (const x of exp) {
    const l = lineBy.get(key(x.policyNo, x.kind, x.endorsementId));
    if (!l) {
      mismatches.push({ kind: x.kind === "clawback" ? "clawback"
        : "missing_policy", insurerId, policyNo: x.policyNo,
        policyId: x.policyId, expectedFils: x.expectedFils,
        receivedFils: fils(0n), differenceFils: fils(-x.expectedFils),
        note: "Not on the statement" });
    } else if (l.commissionFils !== x.expectedFils) {
      mismatches.push({ kind: x.kind === "clawback" ? "clawback"
        : "wrong_rate", insurerId, policyNo: x.policyNo,
        policyId: x.policyId, expectedFils: x.expectedFils,
        receivedFils: l.commissionFils,
        differenceFils: fils(l.commissionFils - x.expectedFils),
        note: x.kind === "clawback"
          ? "Amount taken back differs from the pro-rata amount"
          : `Rate ${Number(l.rateBps) / 100}% paid, ${
            Number(x.rateBps) / 100}% expected` });
    } else matched++;
  }
  for (const l of lines) {
    if (!expBy.has(key(l.policyNo, l.kind, l.endorsementId))) {
      mismatches.push({ kind: "not_in_book", insurerId,
        policyNo: l.policyNo, expectedFils: fils(0n),
        receivedFils: l.commissionFils, differenceFils: l.commissionFils,
        note: "Policy number is not in the book" });
    }
  }
  const expected = sum(exp.map((x) => x.expectedFils));
  const received = st?.totalFils ?? fils(0n);
  return { insurerId, month, expectedFils: expected,
    receivedFils: received, differenceFils: fils(received - expected),
    matchedLines: matched, mismatches };
}

export const reconcileAll = (book: BrokerBook,
  month: string = BROKER_STATEMENT_MONTH): StatementReconciliation[] =>
  book.insurers.map((i) => reconcileStatement(book, i.id, month))
    .filter((r) => r.expectedFils !== 0n || r.receivedFils !== 0n);

// -------------------------------------------------------- book of business

export interface BookRow {
  insurerId: string;
  line: CoverLine;
  commissionLine: CommissionLine;
  policies: number;
  premiumFils: Fils;
  vatFils: Fils;
  /** Annual commission expected on these policies. */
  commissionFils: Fils;
}

export interface BookOfBusiness {
  rows: BookRow[];
  byLine: Record<CoverLine, { policies: number; premiumFils: Fils }>;
  byInsurer: Record<string, { policies: number; premiumFils: Fils }>;
  totalPremiumFils: Fils;
  totalPolicies: number;
}

/** Live policies by insurer and line (policy terms, not endorsements). */
export function bookOfBusiness(book: BrokerBook): BookOfBusiness {
  const live = book.policies.filter(isLive);
  const rows = new Map<string, BookRow>();
  for (const p of live) {
    const line: CoverLine = isMotor(p) ? "motor"
      : isHome(p) ? "home" : "medical";
    const x = book.expectedCommissions.find((e) => e.policyId === p.id
      && (e.kind === "new_business" || e.kind === "renewal"));
    const cl = x?.line ?? (isMotor(p) ? "motor" : "medical_individual");
    const k = `${p.insurerId}|${cl}`;
    const r = rows.get(k) ?? { insurerId: p.insurerId, line,
      commissionLine: cl, policies: 0, premiumFils: fils(0n),
      vatFils: fils(0n), commissionFils: fils(0n) };
    r.policies++;
    r.premiumFils = fils(r.premiumFils + p.premiumFils);
    r.vatFils = fils(r.vatFils + p.vatFils);
    r.commissionFils = fils(r.commissionFils + (x?.expectedFils ?? 0n));
    rows.set(k, r);
  }
  const list = [...rows.values()].sort((a, b) =>
    a.insurerId < b.insurerId ? -1 : a.insurerId > b.insurerId ? 1
      : a.commissionLine < b.commissionLine ? -1 : 1);
  const byLine = { motor: { policies: 0, premiumFils: fils(0n) },
    medical: { policies: 0, premiumFils: fils(0n) },
    home: { policies: 0, premiumFils: fils(0n) } };
  const byInsurer: BookOfBusiness["byInsurer"] = {};
  for (const r of list) {
    byLine[r.line].policies += r.policies;
    byLine[r.line].premiumFils = fils(
      byLine[r.line].premiumFils + r.premiumFils);
    const i = byInsurer[r.insurerId] ?? { policies: 0,
      premiumFils: fils(0n) };
    i.policies += r.policies;
    i.premiumFils = fils(i.premiumFils + r.premiumFils);
    byInsurer[r.insurerId] = i;
  }
  return { rows: list, byLine, byInsurer,
    totalPremiumFils: sum(live.map((p) => p.premiumFils)),
    totalPolicies: live.length };
}

// ---------------------------------------------------------- claims inbox

/** Insurer replies that could not be matched to a claim by reference. */
export const messagesToFile = (book: BrokerBook): InsurerMessage[] =>
  book.insurerMessages.filter((m) => m.status === "to-file");

/** A claim's insurer replies, oldest first. */
export const claimMessages = (book: BrokerBook, claimId: string)
  : InsurerMessage[] => book.insurerMessages
  .filter((m) => m.claimId === claimId);
