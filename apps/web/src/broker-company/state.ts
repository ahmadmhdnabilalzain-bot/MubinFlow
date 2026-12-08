import type { Fils } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import { brokerBook } from "../broker-clients/source";
import { oppPort, withOppState } from "../kernel/opp-port";
import {
  fleetEndorsementId, reduceBrokerFleet, type FleetBody,
} from "../broker-fleets/state";
import { BOOK_INITIAL, staffingOf } from "../broker-book/state";
import { baseStaff } from "../broker-book/assign";
import { SLOT_EMP } from "../broker-book/staff";

/**
 * What a company's people ask for in the client app, and what a company
 * asks for on the public quote journey (corporate side). Append only:
 * every row names who asked and the demo's day, never an Emirates ID or
 * an amount the company did not type. Group medical changes are NOT
 * here: a joiner, a newborn or a leaver is a group medical endorsement
 * (broker-group-medical) marked "requested by the company". This slice
 * holds the fleet changes the staff fleet page lists, and the quote
 * requests that became a CRM opportunity.
 */
export type FleetRequestKind = "fleet-add" | "fleet-remove";

/** A fleet change is first asked for, then taken up by the handler. The
 * insurer is a later, separate step (the staff fleet page). */
export type FleetRequestStatus = "requested" | "taken";

export interface FleetRequest {
  id: string;
  companyId: string;
  kind: FleetRequestKind;
  /** The vehicle to add, as the company described it. */
  vehicle: { make: string; model: string; year: number;
    valueFils: Fils; plate: string } | null;
  /** The fleet vehicle to take off, by its id in the book. */
  vehicleId: string | null;
  /** The plate of the vehicle (typed for an add, read for a removal). */
  plate: string;
  effectiveOn: string;
  note: string;
  /** The company contact who asked. */
  by: string;
  on: string;
  status: FleetRequestStatus;
  /** The staff fleet page's endorsement this request made (its steps
   * are the request's steps), or null for a request with none. */
  endorsementId: string | null;
}

export type QuoteLine = "fleet" | "group-medical";

/** A quote request sent from the public page, with the CRM opportunity
 * it made. `summary` is the attachment summary the handler reads. */
export interface QuoteRequest {
  id: string;
  line: QuoteLine;
  company: string;
  contact: string;
  email: string;
  emirate: string;
  currentInsurer: string;
  renewalOn: string;
  summary: string;
  oppId: string;
  on: string;
}

export interface BrokerCompanySlice {
  bkCoFleet: readonly FleetRequest[];
  bkCoQuotes: readonly QuoteRequest[];
  nextBkCo: number;
}

export const BROKER_COMPANY_INITIAL: BrokerCompanySlice = {
  bkCoFleet: [], bkCoQuotes: [], nextBkCo: 1,
};

/** The fields an input gives; the id is made here. */
export interface FleetRequestIn extends Omit<FleetRequest, "id" |
  "status" | "endorsementId"> {
  /** The endorsement for the staff fleet page, worked out by the
   * caller (fleetAsk.ts); the request is then marked as the company's. */
  endorsement?: FleetBody;
}

/** The CRM side of a quote request: the opportunity and its task. */
export interface QuoteRequestIn extends Omit<QuoteRequest, "id" | "oppId"> {
  offerType: "motor-comprehensive" | "medical-group";
  /** Estimated yearly premium in fils, for the pipeline (an estimate). */
  valueFils: number;
  phone: string;
  /** The staff person who owns the new opportunity and its task. */
  owner: string;
}

export type BrokerCompanyAction =
  | { type: "bkco-fleet-request"; request: FleetRequestIn }
  | { type: "bkco-fleet-take"; id: string }
  | { type: "bkco-quote-request"; request: QuoteRequestIn };

const rid = (n: number, p: string): string =>
  `${p}-${String(n).padStart(3, "0")}`;

/** The sales desk's seat: a public visitor and a client are never
 * staff, so the request is taken by the desk (the same step a client's
 * own acceptance takes). */
const asDesk = (s: DemoState): DemoState => ({ ...s, role: "manager",
  seatGrants: [], readOnly: false, clientId: null });

const addDays = (iso: string, days: number): string => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString()
    .slice(0, 10);
};

/** The opportunity, company, contact and "Prepare the quotation" task
 * of one request, made through the pipeline port; null when the
 * pipeline refused or is not there. */
export function pipelineRecordsFor(s: DemoState, r: QuoteRequestIn)
  : { s: DemoState; oppId: string } | null {
  const day = r.on;
  const closeBy = r.renewalOn >= day ? r.renewalOn : addDays(day, 30);
  const line = r.line === "fleet" ? "Motor fleet" : "Group medical";
  const out = withOppState(asDesk(s), () => oppPort()?.addOpportunity({
    externalId: r.summary, note: r.summary, name: `${r.company}: ${line}`,
    stage: "lead-intake", amountFils: r.valueFils, closeBy,
    owner: r.owner, by: r.owner, on: day, offerType: r.offerType,
    emirate: EMIRATE_VALUE[r.emirate] ?? "",
    company: { name: r.company, city: r.emirate },
    contact: { name: r.contact, title: "Company contact",
      email: r.email, phone: r.phone },
    task: { subject: "Prepare the quotation", note: r.summary,
      due: addDays(day, 1) } }) ?? null);
  const made = out.value;
  const port = oppPort();
  if (made === null || port === null) return null;
  return { s: { ...s, ...port.takeState(out.state) } as DemoState,
    oppId: made.id };
}

/** The account handler of a company now (a reassignment counts). */
export const handlerOf = (s: DemoState, companyId: string): string => {
  const slot = staffingOf(s.brokerBook ?? BOOK_INITIAL.brokerBook, baseStaff)
    .clientStaff(companyId).handler;
  return slot === null ? "" : SLOT_EMP[slot];
};

/** A task for the company's account handler: what was asked and when
 * it starts. Left as it was when the pipeline is not there. */
function withHandlerTask(s: DemoState, r: Omit<FleetRequestIn,
  "endorsement">): DemoState {
  const owner = handlerOf(s, r.companyId);
  const name = brokerBook().clients.find((c) => c.id === r.companyId);
  const port = oppPort();
  if (owner === "" || name === undefined || port?.addTask === undefined) {
    return s;
  }
  const out = withOppState(asDesk(s), () => port.addTask?.({
    company: { name: name.name, city: name.emirate },
    subject: `${r.kind === "fleet-add" ? "Add" : "Remove"} vehicle ` +
      `${r.plate}: ${name.name}`,
    note: `Requested by the company (${r.by}) from ${r.effectiveOn}. ` +
      "See the endorsement on the Fleets page.",
    due: addDays(r.on, 1), owner, by: owner, on: r.on }) ?? false);
  return out.value ? { ...s, ...port.takeState(out.state) } as DemoState
    : s;
}

const EMIRATE_VALUE: Readonly<Record<string, string>> = {
  Dubai: "dubai", "Abu Dhabi": "abu-dhabi", Sharjah: "sharjah" };

export function reduceBrokerCompany(s: DemoState, a: BrokerCompanyAction)
  : DemoState {
  switch (a.type) {
    case "bkco-fleet-request": {
      const dup = s.bkCoFleet.some((x) => x.status === "requested" &&
        x.companyId === a.request.companyId && x.kind === a.request.kind
        && x.plate === a.request.plate);
      if (dup) return s;
      const { endorsement, ...asked } = a.request;
      let next: DemoState = s;
      let endorsementId: string | null = null;
      if (endorsement !== undefined) {
        // The same endorsement staff raise on the fleet page, marked as
        // the company's: its steps, charge and credit are the fleet's.
        const made = reduceBrokerFleet(s, { type: "broker-fleet-endorse",
          endorsement: { ...endorsement, requestedBy: asked.by } });
        if (made === s) return s;
        next = made;
        endorsementId = fleetEndorsementId(s.nextFleetEndorsement);
      }
      next = withHandlerTask(next, asked);
      return { ...next, bkCoFleet: [{ ...asked, endorsementId,
        id: rid(s.nextBkCo, "bkco-fl"), status: "requested" },
      ...s.bkCoFleet], nextBkCo: s.nextBkCo + 1 };
    }
    case "bkco-fleet-take":
      return { ...s, bkCoFleet: s.bkCoFleet.map((x) =>
        x.id === a.id && x.status === "requested"
          ? { ...x, status: "taken" } : x) };
    case "bkco-quote-request": {
      const made = pipelineRecordsFor(s, a.request);
      if (made === null) return s;
      const { offerType: _o, valueFils: _v, phone: _p, owner: _w,
        ...keep } = a.request;
      return { ...made.s, bkCoQuotes: [{ ...keep,
        id: rid(s.nextBkCo, "bkco-qr"), oppId: made.oppId },
      ...s.bkCoQuotes], nextBkCo: s.nextBkCo + 1 };
    }
  }
}

/** Fleet requests still waiting for the handler, newest first. */
export const openFleetRequests = (s: Pick<BrokerCompanySlice, "bkCoFleet">,
  companyId?: string): FleetRequest[] => s.bkCoFleet.filter((x) =>
  x.status === "requested" && (companyId === undefined ||
    x.companyId === companyId));
