import { fils } from "@payroll/engine";
import type { DemoState, Role } from "../demo/state";
import { baseStaff } from "../broker-book/assign";
import { staffingOf, BOOK_INITIAL } from "../broker-book/state";
import { SLOT_EMP } from "../broker-book/staff";
import {
  nextStatus, type GmStatus, type GmStep,
} from "../broker-group-medical/state";
import { oppPort, withOppState } from "../kernel/opp-port";
import {
  claimId, nextClaimStatus, type PropertyClaim, type PropertyClaimKind,
} from "./claims";
import type { EndorseFigures, PropertyEndorseKind } from "./endorse";
import {
  placementFor, placementId, policyFrom, policyId, policyNumber,
  type PropertyPlacement, type PropertyPolicy,
} from "./policy";
import type { PropertyQuote } from "./quote";
import { seededPolicies } from "./seed";
import type { Location, PropertyRisk, Sums } from "./types";

/**
 * Company property in the demo store (module `broker-property`): the
 * requests made on the public page, the quotations staff build, their
 * placement with an insurer and the policy it makes, the endorsements
 * and the claims. Append only; every step names who and the demo's day.
 * The insurer is a simulated outside system.
 */
export interface PropertyRequest {
  id: string;
  company: string;
  /** The book client, when the request came from a client's app. */
  clientId: string | null;
  contact: string;
  email: string;
  phone: string;
  emirate: string;
  summary: string;
  risk: PropertyRisk;
  leadId: string | null;
  oppId: string | null;
  on: string;
}

export interface PropertyEndorsement {
  id: string;
  policyId: string;
  clientId: string;
  kind: PropertyEndorseKind;
  effectiveOn: string;
  /** The location added, or the location with its new sums. */
  location: Location;
  previousSums: Sums | null;
  figures: EndorseFigures;
  status: GmStatus;
  trail: readonly GmStep[];
  requestedBy?: string | undefined;
  undone: boolean;
  by: string;
  role: Role;
  on: string;
}

export interface PropertyCounters {
  request: number; quote: number; placement: number; policy: number;
  endorsement: number; claim: number;
}

export interface PropertyState {
  requests: readonly PropertyRequest[];
  quotes: Readonly<Record<string, PropertyQuote>>;
  placements: readonly PropertyPlacement[];
  policies: readonly PropertyPolicy[];
  endorsements: readonly PropertyEndorsement[];
  claims: readonly PropertyClaim[];
  next: PropertyCounters;
}

export interface BrokerPropertySlice { bkProperty: PropertyState }

export const PROPERTY_INITIAL: BrokerPropertySlice = { bkProperty: {
  requests: [], quotes: {}, placements: [], policies: [],
  endorsements: [], claims: [],
  next: { request: 1, quote: 1, placement: 1, policy: 6,
    endorsement: 1, claim: 1 } } };

export type RequestIn = Omit<PropertyRequest, "id" | "leadId" | "oppId">;
export type EndorsementIn = Omit<PropertyEndorsement, "id" | "status" |
  "trail" | "undone">;
export type ClaimIn = {
  policyId: string; clientId: string; locationId: string;
  kind: PropertyClaimKind; lossOn: string; description: string;
  estimateFils: bigint; photos: readonly string[]; reportedBy: string;
  on: string };

export type BrokerPropertyAction =
  | { type: "bkp-request"; request: RequestIn; owner: string }
  | { type: "bkp-quote-put"; q: PropertyQuote; step: QuoteStep;
    by: string; on: string }
  | { type: "bkp-accept"; quoteId: string; optionId: string; by: string;
    on: string }
  | { type: "bkp-place"; quoteId: string; by: string; on: string }
  | { type: "bkp-confirm"; id: string; by: string; on: string }
  | { type: "bkp-issue"; id: string; by: string; on: string }
  | { type: "bkp-paid"; id: string; by: string; on: string }
  | { type: "bkp-endorse"; endorsement: EndorsementIn }
  | { type: "bkp-endorse-advance"; id: string; to: GmStatus;
    by: string; role: Role; on: string }
  | { type: "bkp-endorse-undo"; id: string }
  | { type: "bkp-claim"; claim: ClaimIn }
  | { type: "bkp-claim-advance"; id: string; by: string; on: string };

export type QuoteStep = "create" | "save" | "issue" | "share" | "revise" |
  "decline";

const pad = (n: number): string => String(n).padStart(3, "0");

const asDesk = (s: DemoState): DemoState => ({ ...s, role: "manager",
  seatGrants: [], readOnly: false, clientId: null });

const addDays = (iso: string, days: number): string => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString()
    .slice(0, 10);
};

const EMIRATE_VALUE: Readonly<Record<string, string>> = {
  Dubai: "dubai", "Abu Dhabi": "abu-dhabi", Sharjah: "sharjah" };

const put = (s: DemoState, p: PropertyState): DemoState =>
  ({ ...s, bkProperty: p });

/** Moves the sales opportunity on, when the pipeline allows it. */
function moveOpp(s: DemoState, oppId: string | null, stage: string,
  by: string, on: string): DemoState {
  const port = oppPort();
  if (oppId === null || port === null) return s;
  const out = withOppState(asDesk(s), () =>
    port.moveOpportunity(oppId, stage, by, on));
  return out.value ? { ...s, ...port.takeState(out.state) } as DemoState
    : s;
}

/** The producer and the account handler for a client's new policy. */
function staffOf(s: DemoState, clientId: string): { producer: string;
  handler: string } {
  const st = staffingOf(s.brokerBook ?? BOOK_INITIAL.brokerBook,
    baseStaff).clientStaff(clientId);
  return { producer: st.producer ?? "PR-01", handler: st.handler ?? "AH-01" };
}

/** Everything the policy is after endorsements that were applied. */
export function effectivePolicy(base: PropertyPolicy,
  all: readonly PropertyEndorsement[]): PropertyPolicy {
  let locations = base.locations;
  for (const e of [...all].reverse()) {
    if (e.policyId !== base.id || e.undone || e.status !== "applied") {
      continue;
    }
    locations = e.kind === "add-location"
      ? [...locations.filter((l) => l.id !== e.location.id), e.location]
      : locations.map((l) => l.id === e.location.id ? e.location : l);
  }
  return locations === base.locations ? base : { ...base, locations };
}

/** Every policy: the seeded ones, then those made here. */
export function allPolicies(p: PropertyState): PropertyPolicy[] {
  return [...seededPolicies(), ...p.policies].map((x) =>
    effectivePolicy(x, p.endorsements));
}

export function reduceBrokerProperty(s: DemoState,
  a: BrokerPropertyAction): DemoState {
  const p = s.bkProperty;
  switch (a.type) {
    case "bkp-request": {
      const n = p.next.request;
      const key = `pq-${pad(n)}`;
      const r = a.request;
      const port = oppPort();
      const client = r.clientId;
      const companyId = client === null ? `b-comp-${key}`
        : `b-comp-${client}`;
      let next: DemoState = s;
      let ids: { leadId: string; oppId: string } | null = null;
      if (port?.addLead !== undefined) {
        const out = withOppState(asDesk(s), () => port.addLead?.({ key,
          name: `${r.company}: ${r.risk.line === "office"
            ? "Offices and shops property" : "Factories and warehouses " +
              "property"}`,
          companyId, company: { name: r.company, city: r.emirate },
          contact: { name: r.contact, title: "Company contact",
            email: r.email, phone: r.phone },
          offerType: r.risk.line === "office" ? "property-office"
            : "property-factory", emirate: EMIRATE_VALUE[r.emirate] ?? "",
          valueFils: 0, closeBy: addDays(r.on, 30), note: r.summary,
          task: { subject: "Prepare the property quotation",
            note: r.summary, due: addDays(r.on, 1) },
          by: a.owner, on: r.on }) ?? null);
        ids = out.value;
        if (ids !== null) next = { ...s,
          ...port.takeState(out.state) } as DemoState;
      }
      const row: PropertyRequest = { ...r, id: `preq-${pad(n)}`,
        leadId: ids?.leadId ?? null, oppId: ids?.oppId ?? null };
      return put(next, { ...p, requests: [row, ...p.requests],
        next: { ...p.next, request: n + 1 } });
    }
    case "bkp-quote-put": {
      const isNew = p.quotes[a.q.id] === undefined;
      const max = /^pq-(\d+)$/.exec(a.q.id);
      const next = max === null ? p.next.quote
        : Math.max(p.next.quote, Number(max[1]) + 1);
      let out = put(s, { ...p, quotes: { ...p.quotes, [a.q.id]: a.q },
        next: { ...p.next, quote: isNew ? next : p.next.quote } });
      if (a.step === "issue" && a.q.oppId !== null) {
        out = moveOpp(out, a.q.oppId, "quote-comparison", a.by, a.on);
      }
      return out;
    }
    case "bkp-accept": {
      const q = p.quotes[a.quoteId];
      if (q === undefined) return s;
      const quote: PropertyQuote = { ...q, status: "accepted",
        acceptance: { optionId: a.optionId, on: a.on, by: a.by } };
      return moveOpp(put(s, { ...p, quotes: { ...p.quotes,
        [q.id]: quote } }), q.oppId, "binding", a.by, a.on);
    }
    case "bkp-place": {
      const q = p.quotes[a.quoteId];
      const opt = q?.options.find((o) => o.id === q.acceptance?.optionId);
      if (q === undefined || opt === undefined || q.status !== "accepted" ||
        p.placements.some((x) => x.quoteId === q.id &&
          x.source === "quote")) return s;
      const n = p.next.placement;
      return put(s, { ...p, placements: [...p.placements,
        placementFor(q, opt, n, a.on, a.by)],
      next: { ...p.next, placement: n + 1 } });
    }
    case "bkp-confirm":
      return put(s, { ...p, placements: p.placements.map((x) =>
        x.id === a.id && x.confirmedOn === null
          ? { ...x, confirmedOn: a.on } : x) });
    case "bkp-issue": {
      const x = p.placements.find((y) => y.id === a.id);
      const q = x === undefined ? undefined : p.quotes[x.quoteId];
      const opt = q?.options.find((o) => o.id === x?.optionId);
      if (x === undefined || q === undefined || opt === undefined ||
        x.confirmedOn === null || x.policyNo !== null) return s;
      const n = p.next.policy;
      const issued: PropertyPlacement = { ...x,
        policyNo: policyNumber(a.on, n), issuedOn: a.on,
        policyId: policyId(n) };
      const pol = policyFrom(q, opt, issued, n, staffOf(s, q.clientRef));
      const out = put(s, { ...p, placements: p.placements.map((y) =>
        y.id === x.id ? issued : y), policies: [...p.policies, pol],
      next: { ...p.next, policy: n + 1 } });
      return moveOpp(out, q.oppId, "issued", a.by, a.on);
    }
    case "bkp-paid":
      return put(s, { ...p, placements: p.placements.map((x) =>
        x.id === a.id && x.policyNo !== null && x.paidOn === null
          ? { ...x, paidOn: a.on } : x) });
    case "bkp-endorse": {
      const e = a.endorsement;
      const open = p.endorsements.some((x) => !x.undone &&
        x.policyId === e.policyId && x.kind === e.kind &&
        x.location.id === e.location.id && x.status !== "applied");
      if (open) return s;
      const n = p.next.endorsement;
      const row: PropertyEndorsement = { ...e,
        id: `pend-${pad(n)}`, status: "requested", undone: false,
        trail: [{ by: e.by, role: e.role, on: e.on,
          status: "requested" }] };
      return put(s, { ...p, endorsements: [row, ...p.endorsements],
        next: { ...p.next, endorsement: n + 1 } });
    }
    case "bkp-endorse-advance": {
      const e = p.endorsements.find((x) => x.id === a.id);
      if (e === undefined || e.undone ||
        nextStatus(e.status, e.figures.totalFils) !== a.to) return s;
      const step: GmStep = { by: a.by, role: a.role, on: a.on,
        status: a.to };
      let placements = p.placements;
      let counter = p.next.placement;
      const pol = allPolicies(p).find((x) => x.id === e.policyId);
      if (a.to === "invoiced" && pol !== undefined) {
        const f = e.figures;
        placements = [...placements, { id: placementId(counter),
          source: "endorsement", quoteId: pol.quoteId ?? "",
          optionId: e.id, insurerId: pol.insurerId,
          clientId: e.clientId, placedOn: a.on, placedBy: a.by,
          confirmedOn: a.on, policyNo: pol.policyNo, issuedOn: a.on,
          paidOn: null, netFils: Number(f.proRataFils),
          vatFils: Number(f.vatFils), totalFils: Number(f.totalFils),
          offerType: pol.line === "office" ? "property-office"
            : "property-factory", companyId: e.clientId,
          policyId: pol.id }];
        counter += 1;
      }
      return put(s, { ...p, placements, next: { ...p.next,
        placement: counter }, endorsements: p.endorsements.map((x) =>
        x.id === a.id ? { ...x, status: a.to,
          trail: [...x.trail, step] } : x) });
    }
    case "bkp-endorse-undo":
      return put(s, { ...p, endorsements: p.endorsements.map((x) =>
        x.id === a.id && (x.status === "requested" ||
          x.status === "sent-to-insurer" || x.status === "confirmed")
          ? { ...x, undone: true } : x) });
    case "bkp-claim": {
      const c = a.claim;
      const n = p.next.claim;
      const row: PropertyClaim = { id: claimId(n), policyId: c.policyId,
        clientId: c.clientId, locationId: c.locationId, kind: c.kind,
        lossOn: c.lossOn, description: c.description,
        estimateFils: fils(c.estimateFils), photos: c.photos,
        status: "reported", reportedBy: c.reportedBy,
        trail: [{ status: "reported", on: c.on, by: c.reportedBy }] };
      return put(s, { ...p, claims: [row, ...p.claims],
        next: { ...p.next, claim: n + 1 } });
    }
    case "bkp-claim-advance":
      return put(s, { ...p, claims: p.claims.map((c) => {
        const to = nextClaimStatus(c.status);
        return c.id === a.id && to !== null ? { ...c, status: to,
          trail: [...c.trail, { status: to, on: a.on, by: a.by }] } : c;
      }) });
  }
}

export { SLOT_EMP };
