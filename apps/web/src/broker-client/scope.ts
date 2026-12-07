import type {
  BrokerBook, BrokerClient, BrokerMessage, Claim, ClientDocument,
  ConsentRecord, Payment, PaymentLink, Policy, PremiumInvoice, Vehicle,
} from "./source";

/**
 * WHAT THE CLIENT SEAT MAY READ (W15a). One place decides which broker
 * records a signed-in client can reach: the records of their own
 * household and nothing else. Every portal page reads the book through
 * `clientView`, never directly, so a record that is not the client's
 * is not in the view at all (not hidden by the page, absent).
 *
 * Left out by construction, whatever the page asks for: the broker's
 * commission, expected commission, insurer statements, producer splits,
 * the opportunity pipeline and quotation internals, claim follow-ups
 * and staff notes, group members of a company, and every staff or pay
 * record. The view types below have no field for them. A broker fee
 * the client is billed (their own invoice line) is theirs and shown;
 * fees paid TO the broker BY an insurer are never in the view.
 *
 * Pure: no clock, no state. Tests read it without a screen.
 */

/** The ids a household owns, per kind of record. */
export interface ClientScope {
  /** The household head (or the company) the seat signs in as. */
  clientId: string;
  /** True when the seat is a company's: its contacts see the company's
   * policies, fleet and invoices, never an employee's medical detail. */
  isCompany: boolean;
  /** The company contact asking, or null (a household head). */
  contactId: string | null;
  householdId: string | null;
  /** The head, spouse and children: the people of the household. */
  personIds: ReadonlySet<string>;
  policyIds: ReadonlySet<string>;
  claimIds: ReadonlySet<string>;
  invoiceIds: ReadonlySet<string>;
  documentIds: ReadonlySet<string>;
  vehicleIds: ReadonlySet<string>;
}

/** The record kinds a client page may open by id. */
export type ClientRecordKind =
  "policy" | "claim" | "invoice" | "document" | "vehicle";

/** The household of a client, as the book records it. */
export function householdPeople(book: BrokerBook, clientId: string)
  : { householdId: string | null; people: string[] } {
  const me = book.clients.find((c) => c.id === clientId);
  if (me === undefined) return { householdId: null, people: [] };
  const h = book.households.find((x) => x.id === me.householdId);
  if (h === undefined) return { householdId: null, people: [clientId] };
  return { householdId: h.id, people: [...new Set([h.headId,
    ...(h.spouseId === undefined ? [] : [h.spouseId]), ...h.childIds,
    ...h.beneficiaryIds.filter((b) => {
      const c = book.clients.find((x) => x.id === b);
      return c?.householdId === h.id;
    })])] };
}

/** The ids the household owns; empty for an unknown client. */
export function clientScope(book: BrokerBook, clientId: string,
  contactId: string | null = null): ClientScope {
  const { householdId, people } = householdPeople(book, clientId);
  const isCompany = book.clients.some((c) => c.id === clientId &&
    c.kind === "company");
  const mine = new Set(people);
  const ids = <T extends { id: string }>(xs: readonly T[],
    own: (x: T) => boolean): Set<string> =>
    new Set(xs.filter(own).map((x) => x.id));
  return { clientId, isCompany, contactId: isCompany ? contactId : null,
    householdId, personIds: mine,
    policyIds: ids(book.policies, (p) => mine.has(p.clientId)),
    claimIds: ids(book.claims, (c) => mine.has(c.clientId)),
    invoiceIds: ids(book.invoices, (i) => mine.has(i.clientId)),
    documentIds: ids(book.documents, (d) => mine.has(d.clientId)),
    vehicleIds: ids(book.vehicles, (v) => mine.has(v.ownerId)) };
}

const SET_OF: Record<ClientRecordKind,
  (s: ClientScope) => ReadonlySet<string>> = {
  policy: (s) => s.policyIds, claim: (s) => s.claimIds,
  invoice: (s) => s.invoiceIds, document: (s) => s.documentIds,
  vehicle: (s) => s.vehicleIds,
};

/** True only for a record of the client's own household. */
export const clientOwns = (s: ClientScope, kind: ClientRecordKind,
  id: string): boolean => SET_OF[kind](s).has(id);

// ------------------------------------------------------------ the view

/** A person of the household: no staff slot, no lead source. */
export type ClientPerson = Pick<BrokerClient, "id" | "name" | "relation" |
  "dob" | "nationality" | "emiratesIdMasked" | "emiratesIdExpiry" |
  "visaExpiry" | "phone" | "email" | "emirate" | "preferredChannel" |
  "clientSince">;

/** A policy without its producer: who sold it is the broker's. */
export type ClientPolicy = Omit<Policy, "producer" | "memberIds"> & {
  /** The account handler the client talks to. */
  handler: Policy["handler"];
};

/** A claim without follow-ups, staff steps or settlement internals. */
export type ClientClaim = Omit<Claim, "followUps" | "history"> & {
  /** Status and time only: staff notes stay with the broker. */
  history: readonly { status: Claim["status"]; at: string }[];
};

/** A document without who uploaded it: that is staff. */
export type ClientDocumentView = Omit<ClientDocument, "uploadedBy">;
/** A message without the staff slot that wrote or took it. */
export type ClientMessage = Omit<BrokerMessage, "staff">;
/** A consent answer without the staff slot that recorded it. */
export type ClientConsent = Omit<ConsentRecord, "recordedBy">;

export interface ClientView {
  scope: ClientScope;
  people: readonly ClientPerson[];
  policies: readonly ClientPolicy[];
  vehicles: readonly Vehicle[];
  claims: readonly ClientClaim[];
  invoices: readonly PremiumInvoice[];
  payments: readonly Payment[];
  paymentLinks: readonly PaymentLink[];
  documents: readonly ClientDocumentView[];
  messages: readonly ClientMessage[];
  consents: readonly ClientConsent[];
}

const PERSON_KEYS = ["id", "name", "relation", "dob", "nationality",
  "emiratesIdMasked", "emiratesIdExpiry", "visaExpiry", "phone", "email",
  "emirate", "preferredChannel", "clientSince"] as const;

/** Only the listed fields: nothing else of the record is copied. */
const person = (c: BrokerClient): ClientPerson => {
  const out: Record<string, unknown> = {};
  for (const k of PERSON_KEYS) if (c[k] !== undefined) out[k] = c[k];
  return out as unknown as ClientPerson;
};

/** The portal's whole read: the household's own records, projected. */
export function clientView(book: BrokerBook, clientId: string,
  contactId: string | null = null): ClientView {
  const scope = clientScope(book, clientId, contactId);
  const mine = scope.personIds;
  const invoices = book.invoices.filter((i) => scope.invoiceIds.has(i.id));
  const myInvoice = new Set(invoices.map((i) => i.id));
  return { scope,
    people: book.clients.filter((c) => mine.has(c.id)).map(person),
    policies: book.policies.filter((p) => scope.policyIds.has(p.id))
      .map(({ producer: _p, memberIds: _m, ...rest }) => rest),
    vehicles: book.vehicles.filter((v) => scope.vehicleIds.has(v.id)),
    claims: book.claims.filter((c) => scope.claimIds.has(c.id) &&
      !(scope.isCompany && c.kind !== "motor"))
      .map(({ followUps: _f, history, ...rest }) => ({ ...rest,
        history: history.map((h) => ({ status: h.status, at: h.at })) })),
    invoices,
    payments: book.payments.filter((p) => myInvoice.has(p.invoiceId)),
    paymentLinks: book.paymentLinks.filter((l) =>
      myInvoice.has(l.invoiceId)),
    documents: book.documents.filter((d) => scope.documentIds.has(d.id))
      .map(({ uploadedBy: _u, ...rest }) => rest),
    messages: book.messages.filter((m) => mine.has(m.clientId))
      .map(({ staff: _s, ...rest }) => rest),
    consents: book.consents.filter((c) => mine.has(c.clientId))
      .map(({ recordedBy: _r, ...rest }) => rest) };
}

/** A company's staff medical claims are private to the employee: the
 * company is told how many there are, never which (the view above
 * leaves them out). 0 for a household. */
export const medicalClaimCount = (book: BrokerBook, scope: ClientScope)
  : number => !scope.isCompany ? 0 : book.claims.filter((c) =>
  scope.claimIds.has(c.id) && c.kind !== "motor").length;

const premiumsOf = (book: BrokerBook, clientId: string) => {
  const own = clientScope(book, clientId);
  return book.invoices.filter((i) => own.invoiceIds.has(i.id) &&
    i.kind === "premium");
};

/** Ready for the app invite: a premium paid and none overdue. */
export const inviteReady = (book: BrokerBook, clientId: string): boolean =>
  hasPaid(book, clientId) && !hasOverdue(book, clientId);

/** True when any premium of the household is overdue: it is not ready
 * for the app invite, whatever else it has paid. */
export const hasOverdue = (book: BrokerBook, clientId: string): boolean =>
  premiumsOf(book, clientId).some((i) => i.status === "overdue");

/**
 * True when the household has paid a premium: an invoice `paid` in
 * full, or `part-paid` on an instalment plan whose first instalment is
 * in (BROKER-STATES: "paid" enables "Send app invite"). The condition
 * for the broker to send the app invite (W15a).
 */
export const hasPaid = (book: BrokerBook, clientId: string): boolean =>
  premiumsOf(book, clientId).some((i) =>
    i.status === "paid" || (i.status === "part-paid" &&
    book.instalmentPlans.some((p) => p.invoiceId === i.id &&
      p.instalments[0]?.paymentId !== undefined)));

/** Invoices still owing: invoiced, link sent, part paid or overdue. */
export const OWING: readonly string[] = ["invoiced", "link-sent",
  "part-paid", "overdue"];
