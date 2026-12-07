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

/**
 * Who a page's own gate lets in: these roles, or a seat holding one of
 * these grants. `noIt` and `noReadOnly` refuse the IT seat and the
 * read-only board whatever else they hold (as the CRM does).
 */
export interface Gate {
  roles: readonly string[];
  grants?: readonly string[];
  noIt?: boolean;
  noReadOnly?: boolean;
}

const BACK_OFFICE = ["finance_officer", "accountant"];
const ONLY_GM: Gate = { roles: ["gm"], grants: BACK_OFFICE };
/** The broker CRM's own rule (crm/access.ts `crmAccess`, broker case):
 * every staff seat but IT and the read-only board; the back office reads. */
const CRM: Gate = { roles: ["gm", "hr", "manager", "employee"],
  noIt: true, noReadOnly: true,
  grants: ["sales_manager", "sales_rep", ...BACK_OFFICE] };

export interface KindInfo {
  /** The module that owns the page. */
  owner: string;
  /** The route, as a person reads it (hash form). */
  route: string;
  /** The page's own gate (the shell's route guard is checked as well). */
  gate: Gate;
  /** False: the record is a part of a parent page (see `note`). */
  ownPage: boolean;
  note: string;
}

export const KINDS: Readonly<Record<RecordKind, KindInfo>> = {
  client: { owner: "broker-clients", route: "#/broker/clients/<id>",
    gate: { roles: STAFF_HR }, ownPage: true, note: "Client 360." },
  policy: { owner: "broker-clients",
    route: "#/broker/clients/<client>/policy/<id>", gate: { roles: STAFF_HR },
    ownPage: true, note: "Facts, client, claims, invoices, quotations." },
  vehicle: { owner: "broker-clients",
    route: "#/broker/clients/<client>/vehicle/<id>", gate: { roles: STAFF_HR },
    ownPage: true, note: "Facts, owner, policies, claims." },
  document: { owner: "broker-clients",
    route: "#/broker/clients/<client>/document/<id>", gate: { roles: STAFF_HR },
    ownPage: true, note: "A sample paper on the client's file." },
  quotation: { owner: "broker-quotes", route: "#/broker/quotes/<id>",
    gate: { roles: STAFF }, ownPage: true,
    note: "A draft opens the builder; any other state the read page." },
  opportunity: { owner: "crm", route: "#/crm/opportunities/<b-id>",
    gate: CRM, ownPage: true,
    note: "The broker CRM pipeline; ids carry b- (crm/broker-seed.ts). " +
      "A lead-intake opportunity is `#/crm/leads/<b-lead-id>`." },
  "motor-claim": { owner: "broker-motorclaims",
    route: "#/broker/motorclaims/claims/<id>", gate: { roles: STAFF },
    ownPage: true, note: "Motor claim, routing, repair tracker." },
  "medical-claim": { owner: "broker-medical-claims",
    route: "#/broker/medical-claims/<id>", gate: { roles: STAFF },
    ownPage: true,
    note: "Reimbursement or pre-authorisation, with the administrator." },
  endorsement: { owner: "broker-group-medical",
    route: "#/broker/group-medical/<company>/endorsements",
    gate: { roles: STAFF }, ownPage: false,
    note: "A row of the company's endorsement history." },
  invoice: { owner: "broker-premiums", route: "#/bkprem/invoice/<id>",
    gate: { roles: STAFF_HR }, ownPage: true,
    note: "Premium invoice, instalments, receipts." },
  "payment-link": { owner: "broker-premiums",
    route: "#/bkprem/invoice/<invoice>", gate: { roles: STAFF_HR },
    ownPage: false, note: "Made and paid on its invoice page (Demo)." },
  statement: { owner: "broker-commission",
    route: "#/broker/commissions/statements/<id>", gate: ONLY_GM,
    ownPage: true,
    note: "An insurer's monthly statement; gm and back office." },
  thread: { owner: "broker-comms", route: "#/broker/comms/client/<client>",
    gate: { roles: STAFF }, ownPage: true,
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
    case "quotation": return at("broker", "quotes", r.id);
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
  | "medical-claims" | "statements" | "expected" | "renewals"
  | "pipeline-renewals" | "messages";

export interface ListInfo {
  where: Where;
  gate: Gate;
}

const HR: Gate = { roles: STAFF_HR };
const SALES: Gate = { roles: STAFF };

export const LISTS: Readonly<Record<ListId, ListInfo>> = {
  clients: { where: at("broker", "clients"), gate: HR },
  premiums: { where: at("bkprem", "premiums"), gate: HR },
  "past-due": { where: at("bkprem", "past-due"), gate: HR },
  quotations: { where: at("broker", "quotes"), gate: SALES },
  "motor-claims": { where: at("broker-motorclaims", "claims"),
    gate: SALES },
  "medical-claims": { where: at("broker-medical-claims"), gate: SALES },
  statements: { where: at("broker-commissions", "statements"),
    gate: ONLY_GM },
  expected: { where: at("broker-commissions", "expected"),
    gate: ONLY_GM },
  renewals: { where: at("broker", "renewals"), gate: SALES },
  "pipeline-renewals": { where: at("crm", "renewals"), gate: CRM },
  messages: { where: at("broker-comms", "client"), gate: SALES },
};

/** True when the seat passes a page's own gate. */
export function passes(g: Gate, seat: { role: string;
  grants: readonly string[]; readOnly?: boolean | undefined }): boolean {
  if (g.noIt === true && seat.role === "it") return false;
  if (g.noReadOnly === true && seat.readOnly === true) return false;
  return g.roles.includes(seat.role) ||
    (g.grants ?? []).some((x) => seat.grants.includes(x));
}
