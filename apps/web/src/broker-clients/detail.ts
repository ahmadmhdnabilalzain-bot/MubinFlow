import type { Fils } from "@payroll/engine";
import { dayWords, docKindWord, plainTitle, staffName, whenWords }
  from "../broker-links/text";
import { insurerName, scopeOf } from "./model";
import { sayIn, type Say } from "./words";
import type {
  BrokerBook, Claim, ClientDocument, Policy, Quote, Vehicle,
} from "./source";

/**
 * The read-only detail pages that open from a client's rows
 * (`#/broker/clients/<id>/<kind>/<record>`): a policy, a claim, a vehicle,
 * a quotation or a document, as plain facts. A record outside the
 * client's own scope
 * (its household for a person) is not found, so a typed link never shows
 * another client's record.
 */
export type DetailKind =
  "policy" | "claim" | "vehicle" | "quote" | "document";
export const DETAIL_KINDS: readonly DetailKind[] =
  ["policy", "claim", "vehicle", "quote", "document"];

export const isDetailKind = (s: string | undefined): s is DetailKind =>
  DETAIL_KINDS.includes(s as DetailKind);

/** A fact's value: words, or an amount in whole fils (through Money). */
export type FactValue = string | { fils: Fils };
export interface Fact { label: string; value: FactValue }
export interface Detail {
  kind: DetailKind;
  title: string;
  /** A short line under the title (status or kind). */
  sub: string;
  facts: Fact[];
}

const f = (label: string, value: FactValue): Fact => ({ label, value });

export const KIND_WORD: Record<Policy["kind"], string> = {
  motor_comprehensive: "Motor, comprehensive",
  motor_third_party: "Motor, third party",
  medical_individual: "Medical, individual",
  medical_family: "Medical, family",
  medical_group: "Medical, group",
  home: "Home insurance",
};

function policy(b: BrokerBook, p: Policy, say: Say): Detail {
  const cars = p.vehicleIds.map((id) => b.vehicles.find((v) => v.id === id))
    .filter((v): v is Vehicle => v !== undefined);
  const people = p.coveredClientIds.map((id) =>
    b.clients.find((c) => c.id === id)?.name ?? id);
  const facts: Fact[] = [
    f("Policy number", p.policyNo), f("Kind", KIND_WORD[p.kind]),
    f("Insurer", insurerName(b, p.insurerId)), f("Plan", p.planName),
    f("Status", say(`st.${p.status}`)), f("Starts", dayWords(p.start)),
    f("Ends", dayWords(p.end)),
    f("Sum insured", { fils: p.sumInsuredFils }), f("Limits", p.limits),
    f("Premium before VAT", { fils: p.premiumFils }),
    f("VAT", { fils: p.vatFils }), f("Total", { fils: p.totalFils }),
  ];
  if (cars.length > 0) {
    facts.push(f("Vehicles", cars.map((v) => `${v.make} ${v.model}, ` +
      v.plate).join("; ")));
  }
  if (people.length > 0) facts.push(f("People covered", people.join(", ")));
  if (p.memberIds.length > 0) {
    facts.push(f("Group members covered", String(p.memberIds.length)));
  }
  if (p.cancelledOn !== undefined) {
    facts.push(f("Cancelled on", dayWords(p.cancelledOn)));
  }
  return { kind: "policy", title: p.policyNo, sub: KIND_WORD[p.kind], facts };
}

const CLAIM_KIND: Record<Claim["kind"], string> = {
  motor: "Motor claim",
  medical_reimbursement: "Medical reimbursement",
  pre_auth: "Pre-authorisation request",
};

function claim(b: BrokerBook, c: Claim, say: Say): Detail {
  const facts: Fact[] = [
    f("Claim number", c.claimNo), f("Kind", CLAIM_KIND[c.kind]),
    f("Status", say(`st.${c.status}`)), f("Claimant", c.claimantName),
    f("Insurer", insurerName(b, c.insurerId)),
    f("Incident on", dayWords(c.incidentOn)),
    f("Filed on", dayWords(c.filedOn)),
    f("Claimed", { fils: c.claimedFils }),
  ];
  if (c.settledFils !== undefined) {
    facts.push(f("Settled", { fils: c.settledFils }));
  }
  facts.push(f("Summary", c.summary));
  for (const h of c.history) {
    const when = `${dayWords(h.at)}: ${say(`st.${h.status}`)}`;
    facts.push(f(when, h.note));
  }
  return { kind: "claim", title: c.claimNo, sub: CLAIM_KIND[c.kind], facts };
}

/** A stored word as shown: "suv" as "SUV", "private" as "Private". */
const sentence = (w: string): string => w.toLowerCase() === "suv" ? "SUV"
  : w === "" ? w : w.charAt(0).toUpperCase() + w.slice(1);

function vehicle(v: Vehicle): Detail {
  return { kind: "vehicle", title: `${v.make} ${v.model} ${v.year}`,
    sub: v.plate, facts: [
      f("Plate", v.plate), f("Year", String(v.year)),
      f("Class", sentence(v.class)), f("Use", sentence(v.use)),
      f("Value", { fils: v.valueFils }),
      f("Registration expires", dayWords(v.registrationExpiry)),
      f("Colour", v.colour)] };
}

function quote(b: BrokerBook, q: Quote, say: Say): Detail {
  const facts: Fact[] = [
    f("Version", String(q.version)),
    f("Status", say(`st.${q.status}`)),
    f("Created", dayWords(q.createdOn)),
    f("Valid until", dayWords(q.validUntil))];
  for (const o of q.options) {
    facts.push(f(`${insurerName(b, o.insurerId)}, ${o.planName}` +
      (o.recommended ? " (recommended)" : ""), { fils: o.premiumFils }));
  }
  facts.push(f("Broker fee", { fils: q.brokerFeeFils }),
    f("Subtotal", { fils: q.subtotalFils }), f("VAT", { fils: q.vatFils }),
    f("Total", { fils: q.totalFils }));
  if (q.acceptedAt !== undefined) {
    facts.push(f("Accepted", whenWords(q.acceptedAt) +
      (q.acceptedVia === undefined ? ""
        : `, ${say(`via.${q.acceptedVia}`)}`)));
  }
  return { kind: "quote", title: `Quotation ${q.id}, version ${q.version}`,
    sub: say(`st.${q.status}`), facts };
}

function document(d: ClientDocument): Detail {
  const facts: Fact[] = [
    f("Title", plainTitle(d.title)), f("Kind", docKindWord(d.kind)),
    f("Uploaded on", dayWords(d.uploadedOn)),
    f("Uploaded by", staffName(d.uploadedBy)),
    f("Sample", "SAMPLE - fictional")];
  if (d.issuedOn !== undefined) {
    facts.push(f("Issued on", dayWords(d.issuedOn)));
  }
  if (d.expiresOn !== undefined) {
    facts.push(f("Expires on", dayWords(d.expiresOn)));
  }
  return { kind: "document", title: plainTitle(d.title), sub: "Sample document",
    facts };
}

/** The detail of one record of the client's scope, or null. */
export function detailOf(b: BrokerBook, clientId: string, kind: DetailKind,
  id: string, say: Say = sayIn("en")): Detail | null {
  const client = b.clients.find((c) => c.id === clientId);
  if (client === undefined) return null;
  const scope = new Set(scopeOf(b, client).map((c) => c.id));
  switch (kind) {
    case "policy": {
      const p = b.policies.find((x) => x.id === id);
      return p !== undefined && (scope.has(p.clientId) ||
        p.coveredClientIds.some((x) => scope.has(x)))
        ? policy(b, p, say) : null;
    }
    case "claim": {
      const c = b.claims.find((x) => x.id === id);
      return c !== undefined && scope.has(c.clientId) ? claim(b, c, say) : null;
    }
    case "vehicle": {
      const v = b.vehicles.find((x) => x.id === id);
      return v !== undefined && scope.has(v.ownerId) ? vehicle(v) : null;
    }
    case "document": {
      const d = b.documents.find((x) => x.id === id);
      return d !== undefined && scope.has(d.clientId) ? document(d) : null;
    }
    case "quote": {
      const q = b.quotes.find((x) => x.id === id);
      const o = q === undefined ? undefined : b.opportunities.find((x) =>
        x.id === q.opportunityId);
      return q !== undefined && o?.clientId !== undefined &&
        scope.has(o.clientId) ? quote(b, q, say) : null;
    }
  }
}

