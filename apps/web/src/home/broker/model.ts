import { fils, type Fils } from "@payroll/engine";
import type { DeskRow } from "../../broker-claimdesk/rows";
import { diffDays } from "../../broker-insights/source";
import type { BrokerBook, Claim, IsoDate, Policy }
  from "../../broker-insights/source";
import { crossSellRows } from "../../broker-insights/model";
import type { StatementCheck } from "../../broker-commission/model";
import { waitingFor as commissionWaiting }
  from "../../broker-commission/waiting";
import type { Books } from "../../broker-premiums/world";
import { openRenewals, renewalCounts }
  from "../../broker-renewals/count";
import type { BrokerRenewalStore } from "../../broker-renewals/state";
import { allQuotes, pastDay, type QuoteRow }
  from "../../broker-quotes/model";
import type { BqState } from "../../broker-quotes/state";

/**
 * The broker Homes' figures (J1). Pure: every number is worked out from
 * the broker data set and from the modules' own live state, which the
 * hook hands in; nothing here reads a clock or a screen. Each figure
 * names the page it is worked out on, so a tile opens that page.
 *
 * Money is whole fils. The demo's day is the book's own `today`.
 */

/** A staff slot the signed-in "Account handler" seat stands for: the
 * first producer. Every "my" figure is that producer's own book. */
export const MY_SLOT = "PR-01";

/** The hour of the demo's day the data set's timers count to
 * (BROKER_NOW, 10:00). */
const NOW_TIME = "10:00";

const inForce = (p: Policy): boolean =>
  p.status === "live" || p.status === "renewal-due";

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

// ----------------------------------------------------------- the book

export interface BookGlance {
  policies: number;
  clients: number;
  /** Annual net premium of the policies in force, whole fils. */
  premium: Fils;
}

export function bookGlance(b: BrokerBook): BookGlance {
  const live = b.policies.filter(inForce);
  return { policies: live.length,
    clients: new Set(live.map((p) => p.clientId)).size,
    premium: sum(live.map((p) => p.premiumFils)) };
}

// ------------------------------------------------------------ renewals

export interface RenewalDue {
  policy: Policy;
  daysLeft: number;
  state: string | null;
}

/** No renewal outcome recorded yet (the sample book as it ships). */
const NO_RENEWALS: BrokerRenewalStore = { outcomes: [], reminders: [] };

/**
 * In-force policies ending within `days` days, today included, that
 * are still open renewals: a policy marked renewed or lost in the
 * renewal store is not one. The rows come from the one renewal reader.
 */
export function renewalsWithin(b: BrokerBook, days: number,
  producer?: string, store: BrokerRenewalStore = NO_RENEWALS)
  : RenewalDue[] {
  return openRenewals(b, store).filter((r) => r.group !== "lapsed"
    && r.daysLeft >= 0 && r.daysLeft <= days
    && (producer === undefined || r.producer === producer))
    .flatMap((r) => {
      const policy = b.policies.find((p) => p.id === r.policyId);
      return policy === undefined ? []
        : [{ policy, daysLeft: r.daysLeft, state: r.state }];
    });
}

export interface RenewalWindows { d15: number; d30: number; d45: number }

/** The headline "due in 15, 30, 45 days": the shared renewal count. */
export function renewalWindows(b: BrokerBook, producer?: string,
  store: BrokerRenewalStore = NO_RENEWALS): RenewalWindows {
  const c = renewalCounts(b, store, producer);
  return { d15: c.within15, d30: c.within30, d45: c.within45 };
}

/** Quoted, accepted or paid renewals are in hand; the rest, ending
 * within 30 days, are at risk of lapsing. */
const IN_HAND = ["renewal-quoted", "accepted", "paid"];

export function renewalsAtRisk(b: BrokerBook, producer?: string,
  store: BrokerRenewalStore = NO_RENEWALS): RenewalDue[] {
  return renewalsWithin(b, 30, producer, store).filter((r) =>
    r.state === null || !IN_HAND.includes(r.state));
}

// ---------------------------------------------------- premiums owed

export interface Owed {
  invoices: number;
  clients: number;
  fils: Fils;
}

/** Past-due premium, from the premium books as they stand now. */
export function overdueOwed(books: Books, clientIds?: ReadonlySet<string>)
  : Owed {
  const rows = books.pastDue.filter((x) => clientIds === undefined ||
    clientIds.has(x.clientId));
  return { invoices: rows.length,
    clients: new Set(rows.map((x) => x.clientId)).size,
    fils: sum(rows.map((x) => x.owed)) };
}

/** Premium invoices still to collect (not credited, not settled). */
export function premiumsDue(books: Books): Owed {
  const rows = books.invoices.filter((v) => !v.credit && v.owed > 0n);
  return { invoices: rows.length,
    clients: new Set(rows.map((v) => v.inv.clientId)).size,
    fils: sum(rows.map((v) => v.owed)) };
}

/** Payment links sent and not yet paid or expired. */
export function linksOut(b: BrokerBook): number {
  return b.paymentLinks.filter((l) =>
    l.status === "sent" || l.status === "opened").length;
}

// -------------------------------------------------------------- claims

const hourOf = (t: string): number =>
  Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16));

/** Whole hours from one data-set time to another (minutes ignored in
 * the day part, counted on the clock part). */
export const hoursBetween = (from: string, to: string): number =>
  diffDays(from.slice(0, 10), to.slice(0, 10)) * 24 +
  (hourOf(to) - hourOf(from)) / 60;

/** Motor claims past the insurer's target for their step (register, or
 * the repair order), by the insurer's own settings. */
export function motorPastTarget(b: BrokerBook): string[] {
  const now = `${b.today}T${NOW_TIME}`;
  const out: string[] = [];
  for (const c of b.claims) {
    if (c.kind !== "motor" || c.motor === undefined) continue;
    const st = b.claimSettings.find((x) => x.insurerId === c.insurerId);
    if (st === undefined) continue;
    const at = (s: string): string | undefined =>
      c.history.find((h) => h.status === s)?.at;
    const sent = at("sent-to-insurer");
    const reg = at("registered");
    if (c.status === "sent-to-insurer" && sent !== undefined &&
      hoursBetween(sent, now) > st.hoursToRegister) out.push(c.id);
    if (c.motor.route === "garage" && reg !== undefined &&
      (c.status === "registered" || c.status === "surveyor-inspection") &&
      hoursBetween(reg, now) > st.hoursToIssueRepairOrder) out.push(c.id);
  }
  return out;
}

const MEDICAL = ["medical_reimbursement", "pre_auth"];

/**
 * Claims past the insurer follow-up target: the claims desk's own
 * "To call" (health red: the target passed and no call is logged
 * since), so the Home tile and the desk show one figure.
 */
export function deskToCall(rows: readonly DeskRow[])
  : { motor: number; medical: number } {
  const red = rows.filter((r) => r.health === "red");
  const motor = red.filter((r) => r.claim.kind === "motor").length;
  return { motor, medical: red.length - motor };
}

const FINAL = ["closed", "paid", "declined", "settled", "authorised"];
const isOpen = (c: Claim): boolean => !FINAL.includes(c.status);

/** Open medical claims with a follow-up whose day has passed. */
export function medicalOverdue(b: BrokerBook): string[] {
  return b.claims.filter((c) => MEDICAL.includes(c.kind) && isOpen(c) &&
    c.followUps.some((f) => f.doneOn === undefined && f.dueOn < b.today))
    .map((c) => c.id);
}

/** Open claims of the given clients (all clients when left out). */
export function openClaims(b: BrokerBook, clientIds?: ReadonlySet<string>)
  : Claim[] {
  return b.claims.filter((c) => isOpen(c) &&
    (clientIds === undefined || clientIds.has(c.clientId)));
}

/** The clients whose producer is `slot`. */
export const clientsOf = (b: BrokerBook, slot: string): Set<string> =>
  new Set(b.clients.filter((c) => c.producer === slot).map((c) => c.id));

// ---------------------------------------------------------- commission

export interface CommissionWait {
  /** Open mismatch lines on statements not yet signed off. */
  mismatches: number;
  /** Insurer statements with a mismatch still to resolve. */
  withMismatch: number;
  /** Statements not yet signed off. */
  unsigned: number;
  /** Statements whose mismatches are all resolved: the principal
   * broker's sign-off is what is left. */
  readyToSign: number;
}

export function commissionWait(cs: readonly StatementCheck[],
  signed: Readonly<Record<string, unknown>>): CommissionWait {
  const w = commissionWaiting(cs, signed);
  return { mismatches: w.reduce((n, x) => n + x.open, 0),
    withMismatch: w.filter((x) => x.open > 0).length,
    unsigned: w.length,
    readyToSign: w.filter((x) => x.open === 0).length };
}

// ---------------------------------------------------------- the pipeline

export const STAGES = ["lead_intake", "risk_assessment",
  "insurer_submission", "quote_comparison", "binding", "issued"] as const;

export interface StageRow {
  stage: (typeof STAGES)[number];
  count: number;
  premium: Fils;
}

/** Opportunities by broker stage, optionally one producer's own. */
export function pipelineByStage(b: BrokerBook, owner?: string): StageRow[] {
  return STAGES.map((stage) => {
    const xs = b.opportunities.filter((o) => o.stage === stage &&
      (owner === undefined || o.owner === owner));
    return { stage, count: xs.length,
      premium: sum(xs.map((o) => o.expectedPremiumFils)) };
  });
}

// ----------------------------------------------------------- quotations

export interface QuoteWait {
  /** Issued or shared, inside their valid-until day. */
  forClient: number;
  /** Open past their day: a new version or let them expire. */
  pastDay: number;
  /** Accepted by the client: the producer places the cover. */
  toPlace: number;
}

/** Who owns a quotation: the producer who made it in this story, else
 * the owner of the opportunity the data set filed it under. */
function ownerOf(bq: BqState, r: { q: { id: string };
  meta: { oppId: string | null; by: string } }, book?: BrokerBook): string {
  if (bq.meta[r.q.id] !== undefined || book === undefined) return r.meta.by;
  const opp = book.opportunities.find((o) => o.id === r.meta.oppId);
  return opp?.owner ?? r.meta.by;
}

/** Quotations waiting for someone, from the store as it stands. */
export function quoteWait(bq: BqState, today: IsoDate, by?: string,
  book?: BrokerBook, keep?: (r: QuoteRow) => boolean): QuoteWait {
  const rows = allQuotes(bq).filter((r) => (by === undefined ||
    ownerOf(bq, r, book) === by) && (keep === undefined || keep(r)));
  const open = rows.filter((r) => r.q.status === "issued" ||
    r.q.status === "shared");
  return { forClient: open.filter((r) => !pastDay(r.q, today)).length,
    pastDay: open.filter((r) => pastDay(r.q, today)).length,
    toPlace: rows.filter((r) => r.q.status === "accepted").length };
}

// ---------------------------------------------------------------- messages

/** Clients whose latest message is theirs: a reply is waiting. */
export function messagesWaiting(b: BrokerBook, clientIds?: ReadonlySet<string>)
  : number {
  const last = new Map<string, { at: string; dir: string }>();
  for (const m of b.messages) {
    if (clientIds !== undefined && !clientIds.has(m.clientId)) continue;
    const was = last.get(m.clientId);
    if (was === undefined || m.at > was.at) {
      last.set(m.clientId, { at: m.at, dir: m.direction });
    }
  }
  return [...last.values()].filter((x) => x.dir === "in").length;
}

// -------------------------------------------------------------- cross-sell

export const crossSellCount = (b: BrokerBook): number =>
  crossSellRows(b).length;
