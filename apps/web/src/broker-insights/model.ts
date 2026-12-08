import { fils, mulDiv, type Fils } from "@payroll/engine";
import type { BkPrem } from "../broker-premiums/state";
import { NO_PREM, pastDueByInvoice, pastDueRows } from
  "../broker-premiums/world";
import {
  addDays,
  ageOn,
  diffDays,
  monthOf,
  type BrokerBook,
  type CommissionLine,
  type IsoDate,
  type Opportunity,
  type Policy,
  type PremiumInvoice,
} from "./source";

/**
 * The broker's dashboards and scores, worked out from the broker data
 * set. Pure: the book and the demo's today go in, plain records come
 * out, money is whole fils and every ratio is whole basis points worked
 * with the engine's `mulDiv` (no floats, no clock). Every score is a
 * sample rule set with its factors listed row by row; none claims to be
 * a statistical model, and nothing here promises a result.
 */

export const LINES: readonly CommissionLine[] = ["motor",
  "medical_individual", "medical_group", "home"];

export const lineOf = (p: Pick<Policy, "kind">): CommissionLine =>
  p.kind.startsWith("motor") ? "motor" : p.kind === "home" ? "home"
    : p.kind === "medical_group" ? "medical_group" : "medical_individual";

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

/** `a` as basis points of `b` (0 when `b` is nothing), half up. */
export function ratioBps(a: bigint, b: bigint): number {
  return b <= 0n ? 0 : Number(mulDiv(fils(a), 10000n, b, "HALF_UP"));
}

/** A real policy term: the data set also holds "-prev" history rows. */
const isTerm = (p: Policy): boolean => !p.id.endsWith("-prev");

/** Cover is in force: live, or live and due for renewal (shared
 * vocabulary, BROKER-STATES.md). */
const isLive = (p: Policy): boolean =>
  p.status === "live" || p.status === "renewal-due";

export const inForceOn = (p: Policy, day: IsoDate): boolean =>
  p.start <= day && day <= p.end &&
  !(p.cancelledOn !== undefined && p.cancelledOn <= day);

const nextMonth = (key: string): string => {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7));
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
};

/** The `n` months ending with `today`'s month, oldest first. */
export function lastMonths(today: IsoDate, n: number): string[] {
  const out = [monthOf(today)];
  while (out.length < n) {
    const first = out[0] ?? monthOf(today);
    out.unshift(monthOf(addDays(`${first}-01`, -1)));
  }
  return out;
}

// ------------------------------------------------------------ the book

export interface GrowthMonth {
  month: string;
  /** Policy terms issued in the month, and their net premium. */
  written: number;
  writtenFils: Fils;
  fresh: number;
  renewed: number;
  /** In force on the last day of the month (or today). */
  inForce: number;
  inForceFils: Fils;
}

/**
 * The change against a year ago is shown only when the premium in
 * force a year ago is at least this share of today's (a quarter):
 * against a thinner base the percentage swings too far to mean much.
 */
export const GROWTH_BASE_MIN_BPS = 2500;

export interface Slice {
  id: string;
  count: number;
  fils: Fils;
  shareBps: number;
}

export interface BookView {
  months: GrowthMonth[];
  nowCount: number;
  nowFils: Fils;
  yearAgoCount: number;
  yearAgoFils: Fils;
  /** In-force premium now against a year ago; null with no base. */
  growthBps: number | null;
  /** True when the year-ago base is large enough to compare with. */
  growthComparable: boolean;
  /** New business written in the last 12 months: first terms only. */
  newCount: number;
  newFils: Fils;
  byLine: Slice[];
  byInsurer: Slice[];
}

const inForceTerms = (b: BrokerBook, day: IsoDate): Policy[] =>
  b.policies.filter((p) => inForceOn(p, day));

function slices(items: readonly Policy[], ids: readonly string[],
  idOf: (p: Policy) => string): Slice[] {
  const total = sum(items.map((p) => p.premiumFils));
  return ids.map((id) => {
    const mine = items.filter((p) => idOf(p) === id);
    const f = sum(mine.map((p) => p.premiumFils));
    return { id, count: mine.length, fils: f, shareBps: ratioBps(f, total) };
  }).sort((a, b) => (b.fils > a.fils ? 1 : b.fils < a.fils ? -1 : 0));
}

export function bookView(b: BrokerBook): BookView {
  const months = lastMonths(b.today, 12).map((m): GrowthMonth => {
    const issued = b.policies.filter((p) => monthOf(p.issuedOn) === m);
    const end = addDays(`${nextMonth(m)}-01`, -1);
    const day = end > b.today ? b.today : end;
    const live = inForceTerms(b, day);
    return { month: m, written: issued.length,
      writtenFils: sum(issued.map((p) => p.premiumFils)),
      fresh: issued.filter((p) => p.renewsPolicyId === undefined).length,
      renewed: issued.filter((p) => p.renewsPolicyId !== undefined).length,
      inForce: live.length, inForceFils: sum(live.map((p) => p.premiumFils)) };
  });
  const now = inForceTerms(b, b.today);
  const ago = inForceTerms(b, addDays(b.today, -365));
  const nowFils = sum(now.map((p) => p.premiumFils));
  const agoFils = sum(ago.map((p) => p.premiumFils));
  const fresh = b.policies.filter((p) => p.renewsPolicyId === undefined
    && p.issuedOn > addDays(b.today, -365) && p.issuedOn <= b.today);
  return { months, nowCount: now.length, nowFils,
    growthComparable: agoFils > 0n
      && agoFils * 10000n >= nowFils * BigInt(GROWTH_BASE_MIN_BPS),
    newCount: fresh.length, newFils: sum(fresh.map((p) => p.premiumFils)),
    yearAgoCount: ago.length, yearAgoFils: agoFils,
    growthBps: agoFils === 0n ? null
      : Number(mulDiv(fils(nowFils - agoFils), 10000n, agoFils, "HALF_UP")),
    byLine: slices(now, LINES, lineOf),
    byInsurer: slices(now, b.insurers.map((i) => i.id), (p) => p.insurerId) };
}

// ------------------------------------------------- insurer profitability

/**
 * Effort units a handler spends on an insurer: one for each policy term
 * placed, one for each endorsement and three for each claim. A plain
 * sample weighting so insurers can be set side by side; the drawer shows
 * the working.
 */
export const EFFORT = { policy: 1, endorsement: 1, claim: 3 } as const;

export interface InsurerRow {
  insurerId: string;
  /** In-force premium placed with the insurer. */
  placedFils: Fils;
  /** Commission earned on its terms and endorsements, net of give-backs. */
  commissionFils: Fils;
  claimsCount: number;
  claimsOpen: number;
  claimedFils: Fils;
  settledFils: Fils;
  /** Claims paid against premium placed, basis points. */
  claimsRatioBps: number;
  policies: number;
  endorsements: number;
  effort: number;
  /** Commission for each effort unit, in fils. */
  perEffortFils: Fils;
  rank: number;
}

const CLOSED = new Set(["settled", "declined", "closed", "authorised"]);

export function insurerRows(b: BrokerBook): InsurerRow[] {
  const live = inForceTerms(b, b.today);
  const rows = b.insurers.map((i): Omit<InsurerRow, "rank"> => {
    const terms = b.policies.filter((p) => isTerm(p) &&
      p.insurerId === i.id);
    const ends = b.endorsements.filter((e) =>
      terms.some((p) => p.id === e.policyId));
    const claims = b.claims.filter((c) => c.insurerId === i.id);
    const commission = sum(b.expectedCommissions
      .filter((x) => x.insurerId === i.id).map((x) => x.expectedFils));
    const effort = terms.length * EFFORT.policy +
      ends.length * EFFORT.endorsement + claims.length * EFFORT.claim;
    const placed = sum(live.filter((p) => p.insurerId === i.id)
      .map((p) => p.premiumFils));
    const settled = sum(claims.map((c) => c.settledFils ?? 0n));
    return { insurerId: i.id, placedFils: placed, commissionFils: commission,
      claimsCount: claims.length,
      claimsOpen: claims.filter((c) => !CLOSED.has(c.status)).length,
      claimedFils: sum(claims.map((c) => c.claimedFils)),
      settledFils: settled, claimsRatioBps: ratioBps(settled, placed),
      policies: terms.length, endorsements: ends.length, effort,
      perEffortFils: effort === 0 ? fils(0n)
        : mulDiv(commission, 1n, BigInt(effort), "HALF_UP") };
  });
  const order = [...rows].sort((a, c) =>
    (c.perEffortFils > a.perEffortFils ? 1
      : c.perEffortFils < a.perEffortFils ? -1 : 0) ||
    a.insurerId.localeCompare(c.insurerId));
  return rows.map((r) => ({ ...r,
    rank: order.findIndex((o) => o.insurerId === r.insurerId) + 1 }));
}

// ------------------------------------------------------------ retention

export interface RetentionLine {
  line: CommissionLine | "all";
  /** Terms that ended in the last twelve months and were renewed. */
  renewed: number;
  lapsed: number;
  /** Renewed as basis points of renewed plus lapsed. */
  rateBps: number;
}

export interface RetentionView {
  from: IsoDate;
  to: IsoDate;
  total: RetentionLine;
  byLine: RetentionLine[];
  /** Live terms that end within the next 90 days. */
  dueSoon: number;
  dueSoonFils: Fils;
}

/** A term counts when it ended in the 12 months to today and was either
 * renewed or lapsed (a term cancelled part way is not a renewal case).
 * The earlier terms of a renewed policy are in the data as "-prev". */
export function retentionView(b: BrokerBook): RetentionView {
  const from = addDays(b.today, -365);
  const ended = b.policies.filter((p) => p.end >= from &&
    p.end <= b.today && (p.status === "renewed" || p.status === "lapsed"));
  const row = (line: RetentionLine["line"], xs: readonly Policy[])
    : RetentionLine => {
    const renewed = xs.filter((p) => p.status === "renewed").length;
    const lapsed = xs.filter((p) => p.status === "lapsed").length;
    return { line, renewed, lapsed,
      rateBps: ratioBps(BigInt(renewed), BigInt(renewed + lapsed)) };
  };
  const soon = b.policies.filter((p) => isTerm(p) && isLive(p) &&
    p.end >= b.today && p.end <= addDays(b.today, 90));
  return { from, to: b.today, total: row("all", ended),
    byLine: LINES.map((l) => row(l, ended.filter((p) => lineOf(p) === l))),
    dueSoon: soon.length, dueSoonFils: sum(soon.map((p) => p.premiumFils)) };
}

// ------------------------------------------------------ cash flow by line

export interface CashLine {
  line: CommissionLine;
  /** Premium and endorsement invoices, VAT included, net of credit
   * notes. */
  billedFils: Fils;
  collectedFils: Fils;
  outstandingFils: Fils;
  pastDueFils: Fils;
  /** Commission earned (net of give-backs) and what the insurers'
   * statements for the statement month printed. */
  commissionFils: Fils;
  statementFils: Fils;
}

export interface CashMonth {
  month: string;
  collected: Record<CommissionLine, Fils>;
}

export interface CashView {
  lines: CashLine[];
  months: CashMonth[];
  totals: Omit<CashLine, "line">;
  pastDueCount: number;
}

/**
 * What has settled an invoice: its payments, or for a credit note (a
 * negative invoice, raised when cover is cancelled or a member leaves)
 * the credit itself, so a credit note nets to nothing outstanding.
 */
const paidOn = (b: BrokerBook, inv: PremiumInvoice): Fils =>
  inv.totalFils < 0n ? inv.totalFils
    : sum(b.payments.filter((p) => p.invoiceId === inv.id)
      .map((p) => p.amountFils));

export function cashView(b: BrokerBook, own: BkPrem = NO_PREM)
  : CashView {
  /** The one past-due rule (broker-premiums `pastDueRows`). */
  const lateRows = pastDueRows(b, own);
  const late = pastDueByInvoice(lateRows);
  const lineOfInvoice = (inv: PremiumInvoice): CommissionLine | null => {
    const p = b.policies.find((x) => x.id === inv.policyId);
    return p === undefined ? null : lineOf(p);
  };
  const lineOfNo = new Map(b.policies.map((p) => [p.policyNo, lineOf(p)]));
  const months = lastMonths(b.today, 6);
  const zero = (): Record<CommissionLine, Fils> => ({ motor: fils(0n),
    medical_individual: fils(0n), medical_group: fils(0n),
    home: fils(0n) });
  const cm: CashMonth[] = months.map((m) => ({ month: m,
    collected: zero() }));
  const lines = LINES.map((line): CashLine => {
    const invs = b.invoices.filter((i) =>
      !["credited", "refunded"].includes(i.status) &&
      lineOfInvoice(i) === line);
    const billed = sum(invs.map((i) => i.totalFils));
    const collected = sum(invs.map((i) => paidOn(b, i)));
    const pastDue = sum(invs.map((i) => late.get(i.id) ?? fils(0n)));
    return { line, billedFils: billed, collectedFils: collected,
      outstandingFils: fils(billed - collected), pastDueFils: pastDue,
      commissionFils: sum(b.expectedCommissions
        .filter((x) => x.line === line).map((x) => x.expectedFils)),
      statementFils: sum(b.statements.flatMap((s) => s.lines)
        .filter((l) => lineOfNo.get(l.policyNo) === line)
        .map((l) => l.commissionFils)) };
  });
  for (const pay of b.payments) {
    const inv = b.invoices.find((i) => i.id === pay.invoiceId);
    const line = inv === undefined ? null : lineOfInvoice(inv);
    const slot = cm.find((x) => x.month === monthOf(pay.at.slice(0, 10)));
    if (line !== null && slot !== undefined) {
      slot.collected[line] = fils(slot.collected[line] + pay.amountFils);
    }
  }
  const col = (k: keyof Omit<CashLine, "line">): Fils =>
    sum(lines.map((l) => l[k]));
  return { lines, months: cm, pastDueCount: lateRows.length,
  totals: { billedFils: col("billedFils"), collectedFils:
    col("collectedFils"), outstandingFils: col("outstandingFils"),
  pastDueFils: col("pastDueFils"), commissionFils: col("commissionFils"),
  statementFils: col("statementFils") } };
}

// --------------------------------------------------------- lead scoring

export type LeadFactorId = "source" | "response" | "line" | "size" |
  "existing" | "expiry" | "documents" | "budget";

/** One factor of a score: the points it gave and the most it can give. */
export interface Factor<Id extends string = string> {
  id: Id;
  points: number;
  max: number;
  /** The fact it was worked from, for the sentence in the drawer. */
  fact: string | number;
}

export type Band = "high" | "medium" | "low";

export interface LeadRow {
  opportunityId: string;
  prospect: string;
  line: Opportunity["line"];
  stage: Opportunity["stage"];
  expectedPremiumFils: Fils;
  score: number;
  band: Band;
  factors: Factor<LeadFactorId>[];
}

export const LEAD_MAX = 100;
const SOURCE_POINTS: Readonly<Record<string, number>> = { referral: 20,
  renewal_inbound: 18, partner: 15, walk_in: 12, website: 10, campaign: 8,
  cold_call: 4 };
export const HIGH_LEAD = 60;
export const MEDIUM_LEAD = 35;

/** The first number whose `upTo` is not below `v`, else `last`. */
function tier(v: number, steps: readonly (readonly [number, number])[],
  last: number): number {
  for (const [upTo, pts] of steps) if (v <= upTo) return pts;
  return last;
}

export function leadRows(b: BrokerBook): LeadRow[] {
  const liveBy = (id: string | undefined): number => id === undefined ? 0
    : b.policies.filter((p) => p.clientId === id && isLive(p))
      .length;
  const open = b.opportunities.filter((o) => o.stage !== "issued");
  return open.map((o): LeadRow => {
    const f = o.facts;
    const expect = Number(o.expectedPremiumFils / 100n);
    const days = f.daysToCurrentExpiry;
    const factors: Factor<LeadFactorId>[] = [
      { id: "source", points: SOURCE_POINTS[f.source] ?? 0, max: 20,
        fact: f.source },
      { id: "response", points: tier(f.firstResponseHours,
        [[1, 15], [4, 10], [24, 5]], 0), max: 15,
      fact: f.firstResponseHours },
      { id: "line", points: expect >= 10000 ? 10 : expect >= 3000 ? 6 : 3,
        max: 10, fact: o.line },
      { id: "size", points: f.riskCount >= 5 ? 10 : f.riskCount >= 2 ? 6 : 2,
        max: 10, fact: f.riskCount },
      { id: "existing", points: f.existingClient
        ? 8 + Math.min(liveBy(o.clientId), 2) : 0, max: 10,
      fact: liveBy(o.clientId) },
      { id: "expiry", points: days === undefined
        ? (f.hasRenewalDate ? 2 : 0)
        : tier(days, [[30, 15], [60, 10], [90, 5]], 2), max: 15,
      fact: days ?? -1 },
      { id: "documents", points: Math.min(f.documentsShared, 3) * 3,
        max: 9, fact: f.documentsShared },
      { id: "budget", points: f.budgetSignal === "firm" ? 10
        : f.budgetSignal === "stated" ? 5 : 0, max: 10,
      fact: f.budgetSignal },
    ];
    const score = Math.min(LEAD_MAX,
      factors.reduce((n, x) => n + x.points, 0));
    return { opportunityId: o.id, prospect: o.prospectName, line: o.line,
      stage: o.stage, expectedPremiumFils: o.expectedPremiumFils, score,
      band: score >= HIGH_LEAD ? "high" : score >= MEDIUM_LEAD ? "medium"
        : "low", factors };
  }).sort((a, c) => c.score - a.score ||
    a.opportunityId.localeCompare(c.opportunityId));
}

// ---------------------------------------------------------- churn risk

export type ChurnFactorId = "pastdue" | "claims" | "price" | "contact";

export interface ChurnRow {
  policyId: string;
  policyNo: string;
  clientId: string;
  line: CommissionLine;
  insurerId: string;
  premiumFils: Fils;
  end: IsoDate;
  daysLeft: number;
  score: number;
  band: Band;
  factors: Factor<ChurnFactorId>[];
}

export const CHURN_MAX = 80;
export const RENEWAL_WINDOW_DAYS = 90;
export const HIGH_CHURN = 40;
export const MEDIUM_CHURN = 20;

/** The last day the broker wrote to or called a client, if ever. */
export function lastContact(b: BrokerBook, clientId: string)
  : IsoDate | null {
  const days = b.messages.filter((m) => m.clientId === clientId)
    .map((m) => m.at.slice(0, 10));
  return days.length === 0 ? null : days.reduce((a, c) => a > c ? a : c);
}

export function churnRows(b: BrokerBook, own: BkPrem = NO_PREM)
  : ChurnRow[] {
  const lateClients = new Set(pastDueRows(b, own).map((x) => x.clientId));
  const yearAgo = addDays(b.today, -365);
  const due = b.policies.filter((p) => isTerm(p) && isLive(p) &&
    p.end >= b.today && p.end <= addDays(b.today, RENEWAL_WINDOW_DAYS));
  return due.map((p): ChurnRow => {
    const pastDue = lateClients.has(p.clientId);
    const claims = b.claims.filter((c) => c.clientId === p.clientId &&
      c.filedOn >= yearAgo);
    const declined = claims.some((c) => c.status === "declined");
    const prev = p.renewsPolicyId === undefined ? undefined
      : b.policies.find((x) => x.id === p.renewsPolicyId);
    const change = prev === undefined || prev.premiumFils === 0n ? null
      : Number(mulDiv(fils(p.premiumFils - prev.premiumFils), 10000n,
        prev.premiumFils, "HALF_UP"));
    const last = lastContact(b, p.clientId);
    const idle = last === null ? 999 : diffDays(last, b.today);
    const factors: Factor<ChurnFactorId>[] = [
      { id: "pastdue", points: pastDue ? 25 : 0, max: 25,
        fact: pastDue ? 1 : 0 },
      { id: "claims", points: declined ? 20 : claims.length >= 2 ? 15
        : claims.length === 1 ? 8 : 0, max: 20, fact: claims.length },
      { id: "price", points: change === null ? 0 : change >= 1000 ? 15
        : change >= 500 ? 8 : 0, max: 15, fact: change ?? 0 },
      { id: "contact", points: idle > 90 ? 20 : idle > 60 ? 12
        : idle > 30 ? 6 : 0, max: 20, fact: idle },
    ];
    const score = factors.reduce((n, x) => n + x.points, 0);
    return { policyId: p.id, policyNo: p.policyNo, clientId: p.clientId,
      line: lineOf(p), insurerId: p.insurerId, premiumFils: p.premiumFils,
      end: p.end, daysLeft: diffDays(b.today, p.end), score,
      band: score >= HIGH_CHURN ? "high" : score >= MEDIUM_CHURN ? "medium"
        : "low", factors };
  }).sort((a, c) => c.score - a.score || a.end.localeCompare(c.end) ||
    a.policyId.localeCompare(c.policyId));
}

// ---------------------------------------------------------- cross-sell

export type CrossDirection = "motor_to_medical" | "medical_to_motor";

export interface CrossRow {
  clientId: string;
  direction: CrossDirection;
  /** The cover they have with the broker now. */
  policyIds: string[];
  /** Annual premium of that cover (a size signal, not a price). */
  existingFils: Fils;
  /** Vehicles they own that no live motor policy covers. */
  bareVehicles: number;
  /** Household members under 18 with no cover of their own. */
  dependants: number;
}

const covers = (p: Policy, clientId: string): boolean =>
  p.clientId === clientId || p.coveredClientIds.includes(clientId);

export function crossSellRows(b: BrokerBook): CrossRow[] {
  const live = b.policies.filter((p) => isTerm(p) && isLive(p));
  const motor = live.filter((p) => lineOf(p) === "motor");
  const medical = live.filter((p) => lineOf(p) !== "motor");
  const rows: CrossRow[] = [];
  for (const c of b.clients) {
    // Policy holders only: a dependant is reached through the holder.
    if (c.segment === "household_member") continue;
    const hasMotor = motor.some((p) => p.clientId === c.id);
    const hasMedical = medical.some((p) => covers(p, c.id));
    const mine = (xs: readonly Policy[]): Policy[] =>
      xs.filter((p) => p.clientId === c.id);
    const bare = b.vehicles.filter((v) => v.ownerId === c.id &&
      !motor.some((p) => p.vehicleIds.includes(v.id))).length;
    const kids = c.householdId === undefined ? 0
      : b.clients.filter((k) => k.householdId === c.householdId &&
        k.relation === "child" && k.dob !== undefined &&
        ageOn(k.dob, b.today) < 18 &&
        !medical.some((p) => covers(p, k.id))).length;
    if (hasMotor && !hasMedical) {
      const ps = mine(motor);
      rows.push({ clientId: c.id, direction: "motor_to_medical",
        policyIds: ps.map((p) => p.id),
        existingFils: sum(ps.map((p) => p.premiumFils)),
        bareVehicles: bare, dependants: kids });
    } else if (hasMedical && !hasMotor) {
      const ps = medical.filter((p) => covers(p, c.id));
      const adult = c.dob === undefined || ageOn(c.dob, b.today) >= 18;
      if (adult && (bare > 0 || c.kind === "company" ||
        c.segment === "household_head")) {
        rows.push({ clientId: c.id, direction: "medical_to_motor",
          policyIds: ps.map((p) => p.id),
          existingFils: sum(ps.map((p) => p.premiumFils)),
          bareVehicles: bare, dependants: kids });
      }
    }
  }
  return rows.sort((a, c) => (c.existingFils > a.existingFils ? 1
    : c.existingFils < a.existingFils ? -1 : 0) ||
    a.clientId.localeCompare(c.clientId));
}

// ---------------------------------------------------------- everything

export interface Insights {
  today: IsoDate;
  book: BookView;
  insurers: InsurerRow[];
  retention: RetentionView;
  cash: CashView;
  leads: LeadRow[];
  churn: ChurnRow[];
  cross: CrossRow[];
}

export function buildInsights(b: BrokerBook, own: BkPrem = NO_PREM)
  : Insights {
  return { today: b.today, book: bookView(b), insurers: insurerRows(b),
    retention: retentionView(b), cash: cashView(b, own), leads: leadRows(b),
    churn: churnRows(b, own), cross: crossSellRows(b) };
}
