import type { Section } from "../demo/state";

/**
 * Every broker record that has a page, who owns the page and which
 * seats may open it. ONE table: the links on every screen, the route
 * map (docs/broker/ROUTES.md) and the tests all read it, so a page and
 * the links to it cannot drift apart.
 */
export type RecordKind =
  | "client" | "policy" | "vehicle" | "document" | "quotation"
  | "opportunity" | "motor-claim" | "medical-claim" | "endorsement"
  | "invoice" | "payment-link" | "statement" | "thread";

/** A record and what its page needs to be addressed. */
export type Ref =
  | { kind: "client"; id: string }
  | { kind: "policy" | "vehicle" | "document"; id: string;
    clientId: string }
  | { kind: "quotation" | "motor-claim" | "medical-claim" | "invoice"
    | "payment-link" | "statement"; id: string }
  | { kind: "opportunity"; id: string; lead: boolean }
  | { kind: "endorsement"; id: string; companyId: string }
  | { kind: "thread"; id: string };

export interface Where { section: Section; rest: string[] }

/** The seats of the broker's own staff pages. */
export const STAFF = ["gm", "manager", "employee"] as const;
/** Staff and HR: the client pages and the premium pages. */
export const STAFF_HR = ["gm", "manager", "employee", "hr"] as const;

export interface KindInfo {
  /** The module that owns the page. */
  owner: string;
  /** The route, as a person reads it (hash form). */
  route: string;
  /** Seats named by the page's own gate; null: the nav registry alone. */
  roles: readonly string[] | null;
  /** False: the record is a part of a parent page (see `note`). */
  ownPage: boolean;
  note: string;
}

export const KINDS: Readonly<Record<RecordKind, KindInfo>> = {
  client: { owner: "broker-clients", route: "#/broker/clients/<id>",
    roles: STAFF_HR, ownPage: true, note: "Client 360." },
  policy: { owner: "broker-clients",
    route: "#/broker/clients/<client>/policy/<id>", roles: STAFF_HR,
    ownPage: true, note: "Facts, client, claims, invoices, quotations." },
  vehicle: { owner: "broker-clients",
    route: "#/broker/clients/<client>/vehicle/<id>", roles: STAFF_HR,
    ownPage: true, note: "Facts, owner, policies, claims." },
  document: { owner: "broker-clients",
    route: "#/broker/clients/<client>/document/<id>", roles: STAFF_HR,
    ownPage: true, note: "A sample paper on the client's file." },
  quotation: { owner: "broker-quotes", route: "#/broker/quotes/<id>",
    roles: STAFF, ownPage: true,
    note: "A draft opens the builder; any other state the read page." },
  opportunity: { owner: "crm",
    route: "#/crm/opportunities/<b-id> or #/crm/leads/<b-lead-id>",
    roles: null, ownPage: true,
    note: "The broker CRM pipeline; ids carry b- (crm/broker-seed.ts)." },
  "motor-claim": { owner: "broker-motorclaims",
    route: "#/broker/motorclaims/claims/<id>", roles: STAFF,
    ownPage: true, note: "Motor claim, routing, repair tracker." },
  "medical-claim": { owner: "broker-medical-claims",
    route: "#/broker/medical-claims/<id>", roles: STAFF, ownPage: true,
    note: "Reimbursement or pre-authorisation, with the administrator." },
  endorsement: { owner: "broker-group-medical",
    route: "#/broker/group-medical/<company>/endorsements",
    roles: STAFF, ownPage: false,
    note: "A row of the company's endorsement history." },
  invoice: { owner: "broker-premiums", route: "#/bkprem/invoice/<id>",
    roles: STAFF_HR, ownPage: true,
    note: "Premium invoice, instalments, receipts." },
  "payment-link": { owner: "broker-premiums",
    route: "#/bkprem/invoice/<invoice>", roles: STAFF_HR,
    ownPage: false, note: "Made and paid on its invoice page (Demo)." },
  statement: { owner: "broker-commission",
    route: "#/broker/commissions/statements/<id>", roles: null,
    ownPage: true, note: "An insurer's monthly statement; gm and back office." },
  thread: { owner: "broker-comms", route: "#/broker/comms/client/<client>",
    roles: STAFF, ownPage: true,
    note: "One client's conversation; the client id is the thread id." },
};

const at = (section: Section, ...rest: string[]): Where =>
  ({ section, rest });

/** Where a record's page is (the first two parts of a hash). */
export function whereOf(r: Ref): Where {
  switch (r.kind) {
    case "client": return at("broker", "clients", r.id);
    case "policy": case "vehicle": case "document":
      return at("broker", "clients", r.clientId, r.kind, r.id);
    case "quotation": return at("broker-quotes", r.id);
    case "opportunity": return at("crm", r.lead ? "leads" : "opportunities",
      r.lead ? `b-lead-${r.id}` : `b-${r.id}`);
    case "motor-claim": return at("broker-motorclaims", "claims", r.id);
    case "medical-claim": return at("broker-medical-claims", r.id);
    case "endorsement": return at("broker-group-medical", r.companyId,
      "endorsements");
    case "invoice": case "payment-link": return at("bkprem", "invoice",
      r.id);
    case "statement": return at("broker-commissions", "statements", r.id);
    case "thread": return at("broker-comms", "client", r.id);
  }
}

/** The lists the figures and tiles open (a list is not a record). */
export type ListId =
  | "clients" | "premiums" | "past-due" | "quotations" | "motor-claims"
  | "medical-claims" | "statements" | "expected" | "renewals" | "messages";

export interface ListInfo {
  where: Where;
  roles: readonly string[] | null;
}

export const LISTS: Readonly<Record<ListId, ListInfo>> = {
  clients: { where: at("broker", "clients"), roles: STAFF_HR },
  premiums: { where: at("bkprem", "premiums"), roles: STAFF_HR },
  "past-due": { where: at("bkprem", "past-due"), roles: STAFF_HR },
  quotations: { where: at("broker-quotes"), roles: STAFF },
  "motor-claims": { where: at("broker-motorclaims", "claims"),
    roles: STAFF },
  "medical-claims": { where: at("broker-medical-claims"), roles: STAFF },
  statements: { where: at("broker-commissions", "statements"),
    roles: null },
  expected: { where: at("broker-commissions", "expected"), roles: null },
  renewals: { where: at("crm", "renewals"), roles: null },
  messages: { where: at("broker-comms", "client"), roles: STAFF },
};
