import type { Fils } from "@payroll/engine";
import { addDays, diffDays } from "./source";
import type {
  BrokerBook, BrokerLine, CoverLine, Channel, ClaimKind, ClaimState,
  DocumentKind, HomeDetails,
  Emirate, InvoiceKind, PaymentMethod,
  PolicyKind, PolicyStatus, Vehicle,
} from "./source";
import { IN_FORCE } from "./source";
import {
  clientView, type ClientPerson, type ClientView,
} from "../broker-client/scope";

/**
 * Who sees what in the client's app (W15b), in ONE place.
 *
 * `scopeFor` is the only door: it takes the whole broker book and a
 * household, and returns plain "portal" records for that household and
 * nothing else. The portal types below leave out, by construction, every
 * field a client must never see: the broker's commission, fees from
 * insurers, producer splits, staff slots (producer, handler) and any
 * pay or staff data. A page cannot show what the type does not carry.
 * Another household's records are never copied in.
 */

/** The household the demo signs in as (motor, family medical, a claim
 * and two open invoices). The shell may pass another. */
const lineOfKind = (k: PolicyKind): CoverLine =>
  k.startsWith("motor") ? "motor" : k === "home" ? "home" : "medical";

export const DEMO_HOUSEHOLD_ID = "hh-006";

export interface PortalPerson {
  id: string;
  name: string;
  relation: string;
  dob?: string | undefined;
}

export interface PortalVehicle {
  id: string;
  label: string;
  plate: string;
  year: number;
  use: Vehicle["use"];
  registrationExpiry: string;
}

export interface PortalPolicy {
  id: string;
  policyNo: string;
  kind: PolicyKind;
  line: CoverLine;
  insurerId: string;
  insurerName: string;
  planName: string;
  medicalPlanId?: string | undefined;
  /** A home policy: the home and what is covered. */
  home?: HomeDetails | undefined;
  status: PolicyStatus;
  start: string;
  end: string;
  daysToEnd: number;
  sumInsuredFils: Fils;
  /** What the client pays: premium plus VAT. */
  totalFils: Fils;
  vehicles: readonly PortalVehicle[];
  people: readonly PortalPerson[];
}

export interface PortalClaim {
  id: string;
  claimNo: string;
  kind: ClaimKind;
  policyId: string;
  policyNo: string;
  claimantName: string;
  insurerName: string;
  incidentOn: string;
  filedOn: string;
  claimedFils: Fils;
  settledFils?: Fils | undefined;
  status: ClaimState;
  /** The latest note on the claim, as the handler would tell it. */
  lastNote: string;
  lastAt: string;
  summary: string;
}

export interface PortalInvoice {
  id: string;
  invoiceNo: string;
  policyId?: string | undefined;
  policyNo?: string | undefined;
  kind: InvoiceKind;
  issuedOn: string;
  dueOn: string;
  totalFils: Fils;
  paidFils: Fils;
  dueFils: Fils;
  pastDue: boolean;
  daysToDue: number;
  paid: boolean;
  /** The simulated pay link, when one was sent. */
  link?: { url: string; expiresOn: string; status: string } | undefined;
  instalments: readonly { n: number; dueOn: string; amountFils: Fils;
    paid: boolean }[];
}

export interface PortalPayment {
  id: string;
  invoiceNo: string;
  at: string;
  amountFils: Fils;
  method: PaymentMethod;
}

export interface PortalDocument {
  id: string;
  kind: DocumentKind;
  title: string;
  fileName: string;
  /** Whose paper it is (the client or a household member). */
  holder: string;
  policyId?: string | undefined;
  issuedOn?: string | undefined;
  expiresOn?: string | undefined;
}

export interface PortalMessage {
  id: string;
  /** Written in this app (Demo: nothing is sent anywhere). */
  app?: boolean | undefined;
  channel: Channel;
  direction: "in" | "out";
  at: string;
  subject?: string | undefined;
  body: string;
}

export interface ClientScope {
  today: string;
  householdId: string;
  headId: string;
  headName: string;
  /** The household's own people only. */
  people: readonly PortalPerson[];
  emirate: Emirate;
  policies: readonly PortalPolicy[];
  claims: readonly PortalClaim[];
  invoices: readonly PortalInvoice[];
  payments: readonly PortalPayment[];
  documents: readonly PortalDocument[];
  messages: readonly PortalMessage[];
}

const RELATION: Record<string, string> = {
  head: "Policy holder", spouse: "Spouse", child: "Child",
  parent: "Parent",
};

const person = (c: ClientPerson): PortalPerson =>
  ({ id: c.id, name: c.name, relation: RELATION[c.relation ?? "head"]
    ?? "Family", dob: c.dob });

const sumFils = (xs: readonly Fils[]): Fils =>
  xs.reduce((s, x) => s + x, 0n) as Fils;

/**
 * The portal's records, projected from the client's own `ClientView`
 * (broker-client/scope.ts, W15a: the one door to the book). `book`
 * supplies reference facts only (insurer names, the demo's today),
 * never a client record. Null when the view has no head person.
 */
export function portalScope(view: ClientView, book: BrokerBook)
  : ClientScope | null {
  const head = view.people.find((x) => x.id === view.scope.clientId);
  if (!head) return null;
  const insurer = (id: string): string =>
    book.insurers.find((i) => i.id === id)?.name ?? "Insurer";
  const today = book.today;
  const policies: PortalPolicy[] = view.policies
    .filter((p) => !p.id.endsWith("-prev")).map((p) => ({
      id: p.id, policyNo: p.policyNo, kind: p.kind,
      line: lineOfKind(p.kind),
      insurerId: p.insurerId, insurerName: insurer(p.insurerId),
      planName: p.planName, medicalPlanId: p.medicalPlanId,
      home: p.home,
      status: p.status, start: p.start, end: p.end,
      daysToEnd: diffDays(today, p.end),
      sumInsuredFils: p.sumInsuredFils, totalFils: p.totalFils,
      vehicles: p.vehicleIds.flatMap((vid) => {
        const v = view.vehicles.find((x) => x.id === vid);
        return v ? [{ id: v.id, label: `${v.year} ${v.make} ${v.model}`,
          plate: v.plate, year: v.year, use: v.use,
          registrationExpiry: v.registrationExpiry }] : [];
      }),
      people: p.coveredClientIds.flatMap((cid) => {
        const c = view.people.find((x) => x.id === cid);
        return c ? [person(c)] : [];
      }),
    }));
  const policyNo = new Map(policies.map((p) => [p.id, p.policyNo]));

  const claims: PortalClaim[] = view.claims.map((c) => {
    const last = c.history[c.history.length - 1];
    return { id: c.id, claimNo: c.claimNo, kind: c.kind,
      policyId: c.policyId, policyNo: policyNo.get(c.policyId) ?? "",
      claimantName: c.claimantName, insurerName: insurer(c.insurerId),
      incidentOn: c.incidentOn, filedOn: c.filedOn,
      claimedFils: c.claimedFils, settledFils: c.settledFils,
      status: c.status, lastNote: "", lastAt: last?.at ?? c.filedOn,
      summary: c.summary };
  });

  const myInvoices = view.invoices.filter((i) => i.status !== "credited"
    && i.status !== "refunded");
  const invoices: PortalInvoice[] = myInvoices.map((i) => {
    const paid = sumFils(view.payments
      .filter((p) => p.invoiceId === i.id).map((p) => p.amountFils));
    const due = (i.totalFils - paid > 0n ? i.totalFils - paid : 0n) as Fils;
    const link = view.paymentLinks.find((l) => l.invoiceId === i.id
      && l.status !== "paid");
    const plan = book.instalmentPlans.find((x) => x.invoiceId === i.id);
    // With a plan, what is due and what is late follow the instalments
    // (the books' own rule): only a missed, unpaid instalment is late.
    const open = plan?.instalments.filter((x) => x.paymentId === undefined)
      ?? [];
    const dueOn = plan === undefined ? i.dueOn
      : open.find((x) => x.dueOn < today)?.dueOn ?? open[0]?.dueOn
        ?? i.dueOn;
    return { id: i.id, invoiceNo: i.invoiceNo, policyId: i.policyId,
      policyNo: i.policyId ? policyNo.get(i.policyId) : undefined,
      kind: i.kind, issuedOn: i.issuedOn, dueOn,
      totalFils: i.totalFils, paidFils: paid, dueFils: due,
      pastDue: due > 0n && dueOn < today,
      daysToDue: diffDays(today, dueOn), paid: due === 0n,
      link: link ? { url: link.url, expiresOn: link.expiresOn,
        status: link.status } : undefined,
      instalments: (plan?.instalments ?? []).map((x) => ({ n: x.n,
        dueOn: x.dueOn, amountFils: x.amountFils,
        paid: x.paymentId !== undefined })) };
  });
  const invNo = new Map(myInvoices.map((i) => [i.id, i.invoiceNo]));
  const payments: PortalPayment[] = view.payments
    .filter((p) => invNo.has(p.invoiceId))
    .map((p) => ({ id: p.id, invoiceNo: invNo.get(p.invoiceId) ?? "",
      at: p.at, amountFils: p.amountFils, method: p.method }))
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  const documents: PortalDocument[] = view.documents.map((d) =>
    ({ id: d.id, kind: d.kind, title: d.title, fileName: d.fileName,
      holder: view.people.find((x) => x.id === d.clientId)?.name
        ?? head.name, policyId: d.policyId, issuedOn: d.issuedOn,
      expiresOn: d.expiresOn }));
  const messages: PortalMessage[] = view.messages
    .map((m) => ({ id: m.id, channel: m.channel, direction: m.direction,
      at: m.at, subject: m.subject, body: m.body }))
    .sort((a, b) => (a.at < b.at ? -1 : 1));
  return { today, householdId: view.scope.householdId ?? "",
    headId: head.id, headName: head.name,
    people: view.people.map(person), emirate: head.emirate, policies,
    claims, invoices, payments, documents, messages };
}

/** The household's scope by household id (tests and demos): built
 * through W15a's `clientView`, so there is still one door. */
export function scopeFor(book: BrokerBook, householdId: string)
  : ClientScope | null {
  const hh = book.households.find((h) => h.id === householdId);
  return hh ? portalScope(clientView(book, hh.headId), book) : null;
}

/** A live policy (not lapsed, cancelled or already renewed). */
export const isLive = (p: PortalPolicy): boolean =>
  IN_FORCE.includes(p.status);

/** Days before the end at which "renewal due" shows on Home. */
export const RENEWAL_WINDOW_DAYS = 45;

export const renewalsDue = (s: ClientScope): PortalPolicy[] =>
  s.policies.filter((p) => isLive(p) && p.daysToEnd >= 0
    && p.daysToEnd <= RENEWAL_WINDOW_DAYS)
    .sort((a, b) => a.daysToEnd - b.daysToEnd);

export const openInvoices = (s: ClientScope): PortalInvoice[] =>
  s.invoices.filter((i) => !i.paid)
    .sort((a, b) => (a.dueOn < b.dueOn ? -1 : 1));

const CLOSED: readonly ClaimState[] =
  ["settled", "declined", "closed", "paid"];

export const openClaims = (s: ClientScope): PortalClaim[] =>
  s.claims.filter((c) => !CLOSED.includes(c.status));

/** A date a number of days on (for tests and "due in" words). */
export const dayPlus = (iso: string, n: number): string => addDays(iso, n);

/** The part of a motor claim kept in the story that the client's list
 * needs (broker-motorclaims `McCase`, narrowed so this file never
 * reads that module's store). */
export interface StoryClaim {
  id: string;
  claimNo: string;
  policyId: string;
  submittedOn: string | null;
  route: string | null;
  account?: { on: string } | undefined;
}

/** A medical claim sent from the app, as the list needs it. */
export interface StoryMedical {
  id: string;
  claimNo: string;
  policyId: string;
  person: string;
  amountFils: Fils;
  treatedOn: string;
  filedOn: string;
}

/**
 * The household's own scope with the motor claims submitted in the
 * story added (a claim the client started in the app, or one a handler
 * started for them). Only claims on the household's own policies and
 * only once submitted: a draft is not a claim yet. A claim the handler
 * has routed reads "with your handler", never the routing itself.
 */
export function withStoryClaims(sc: ClientScope,
  cases: Readonly<Record<string, StoryClaim>>,
  medical: readonly StoryMedical[] = []): ClientScope {
  const mine = new Map(sc.policies.map((p) => [p.id, p]));
  const known = new Set(sc.claims.map((c) => c.id));
  const added: PortalClaim[] = [];
  for (const c of Object.values(cases)) {
    const pol = mine.get(c.policyId);
    if (pol === undefined || c.submittedOn === null || known.has(c.id)) {
      continue;
    }
    added.push({ id: c.id, claimNo: c.claimNo, kind: "motor",
      policyId: pol.id, policyNo: pol.policyNo, claimantName: sc.headName,
      insurerName: pol.insurerName, incidentOn: c.account?.on
        ?? c.submittedOn, filedOn: c.submittedOn, claimedFils: 0n as Fils,
      status: c.route === null ? "submitted" : "received", lastNote: "",
      lastAt: c.submittedOn, summary: "Motor accident" });
  }
  for (const m of medical) {
    const pol = mine.get(m.policyId);
    if (pol === undefined || known.has(m.id)) continue;
    added.push({ id: m.id, claimNo: m.claimNo,
      kind: "medical_reimbursement", policyId: pol.id,
      policyNo: pol.policyNo, claimantName: m.person,
      insurerName: pol.insurerName, incidentOn: m.treatedOn,
      filedOn: m.filedOn, claimedFils: m.amountFils, status: "submitted",
      lastNote: "", lastAt: m.filedOn, summary: "Medical reimbursement" });
  }
  return added.length === 0 ? sc
    : { ...sc, claims: [...added.reverse(), ...sc.claims] };
}

/**
 * A policy's certificate is available once its premium is paid in
 * full, or the first instalment of a plan is (BROKER-STATES: premium
 * and payment). A policy with no premium invoice on the household's
 * list has nothing to wait for.
 */
export function certificateReady(sc: ClientScope, policyId: string)
  : boolean {
  const mine = sc.invoices.filter((i) => i.policyId === policyId
    && i.kind === "premium");
  return mine.every((i) => i.paid || i.instalments[0]?.paid === true);
}
