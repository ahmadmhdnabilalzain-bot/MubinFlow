import type {
  BrokerBook, Claim, Policy, Quote,
} from "../broker-clients/source";
import { dayWords } from "./text";
import { KIND_WORD } from "../broker-clients/detail";
import { EN } from "../broker-clients/words";
import type { Ref } from "./targets";

/**
 * What a record is related to, worked out from the broker book alone (no
 * React, no clock, no store). A page shows these as links; the links
 * themselves are made, and checked against the seat, by `useLinks`.
 * Only records of the same client are ever related, so a page never
 * names another client's record.
 */
export type GroupId =
  | "client" | "policy" | "policies" | "vehicle" | "vehicles" | "claims"
  | "invoices" | "quotations" | "opportunity" | "endorsements";

export interface Item { key: string; ref: Ref; title: string; sub: string }
export interface Group { id: GroupId; items: Item[] }

type Opp = BrokerBook["opportunities"][number];
type Line = "motor" | "medical";

export const lineOf = (p: Policy): Line =>
  p.kind.startsWith("motor") ? "motor" : "medical";

export const claimRef = (c: Claim): Ref => c.kind === "motor"
  ? { kind: "motor-claim", id: c.id } : { kind: "medical-claim", id: c.id };

export const oppRef = (o: Opp): Ref =>
  ({ kind: "opportunity", id: o.id, lead: o.stage === "lead_intake" });

const insurer = (b: BrokerBook, id: string): string =>
  b.insurers.find((i) => i.id === id)?.name ?? id;

const clientItem = (b: BrokerBook, id: string): Item[] => {
  const c = b.clients.find((x) => x.id === id);
  return c === undefined ? [] : [{ key: c.id,
    ref: { kind: "client", id: c.id }, title: c.name,
    sub: c.kind === "company" ? "Company" : "Person" }];
};

const policyItem = (p: Policy): Item => ({ key: p.id,
  ref: { kind: "policy", id: p.id, clientId: p.clientId },
  title: p.policyNo, sub: `${KIND_WORD[p.kind]}. ${
    EN[`st.${p.status}` as keyof typeof EN]}` });

const claimItem = (b: BrokerBook, c: Claim): Item => ({ key: c.id,
  ref: claimRef(c), title: c.claimNo,
  sub: `${c.claimantName}, ${c.status.replace(/-/g, " ")} (${
    insurer(b, c.insurerId)})` });

const quoteItem = (q: Quote): Item => ({ key: q.id,
  ref: { kind: "quotation", id: q.id }, title: `${q.id}, version ${q.version}`,
  sub: q.status });

const vehicleItem = (b: BrokerBook, id: string, clientId: string): Item[] => {
  const v = b.vehicles.find((x) => x.id === id);
  return v === undefined ? [] : [{ key: v.id,
    ref: { kind: "vehicle", id: v.id, clientId },
    title: `${v.make} ${v.model} ${v.year}`, sub: v.plate }];
};

/** The client's quotations for the policy's line (or any, no policy). */
function quotesOf(b: BrokerBook, clientId: string, line: Line | null)
  : Quote[] {
  const opps = b.opportunities.filter((o) => o.clientId === clientId &&
    (line === null || o.line === line));
  return opps.flatMap((o) => o.quoteIds.map((id) =>
    b.quotes.find((q) => q.id === id)).filter((q): q is Quote =>
    q !== undefined));
}

/** Invoices of a policy, and of its endorsements. */
function invoicesOf(b: BrokerBook, p: Policy,
  live?: ReadonlyMap<string, string>): Item[] {
  const ends = new Set(b.endorsements.filter((e) => e.policyId === p.id)
    .map((e) => e.id));
  return b.invoices.filter((i) => i.policyId === p.id ||
    (i.endorsementId !== undefined && ends.has(i.endorsementId)))
    .map((i) => ({ key: i.id, ref: { kind: "invoice", id: i.id } as Ref,
      title: i.invoiceNo, sub: `${i.kind.replace(/_/g, " ")}, ${
        (live?.get(i.id) ?? i.status).replace(/-/g, " ")}` }));
}

const group = (id: GroupId, items: Item[]): Group[] =>
  items.length === 0 ? [] : [{ id, items }];

export function relatedOfPolicy(b: BrokerBook, id: string,
  live?: ReadonlyMap<string, string>): Group[] {
  const p = b.policies.find((x) => x.id === id);
  if (p === undefined) return [];
  return [
    ...group("client", clientItem(b, p.clientId)),
    ...group("claims", b.claims.filter((c) => c.policyId === p.id)
      .map((c) => claimItem(b, c))),
    ...group("invoices", invoicesOf(b, p, live)),
    ...group("quotations", quotesOf(b, p.clientId, lineOf(p))
      .map(quoteItem)),
    ...group("vehicles", p.vehicleIds.flatMap((v) =>
      vehicleItem(b, v, p.clientId))),
    ...group("endorsements", b.endorsements.filter((e) =>
      e.policyId === p.id).map((e) => ({ key: e.id,
      ref: { kind: "endorsement", id: e.id, companyId: p.clientId } as Ref,
      title: e.description, sub: `${dayWords(e.effectiveOn)}, ${
        e.status.replace(/-/g, " ")}` }))),
  ];
}

/** A claim's client, policy and vehicle (the ids, for a claim started
 * in the app that the data set does not hold). */
export function relatedOfIds(b: BrokerBook, ids: { clientId: string;
  policyId: string; vehicleId?: string | undefined }): Group[] {
  const p = b.policies.find((x) => x.id === ids.policyId);
  return [
    ...group("client", clientItem(b, ids.clientId)),
    ...group("policy", p === undefined ? [] : [policyItem(p)]),
    ...group("vehicle", ids.vehicleId === undefined ? []
      : vehicleItem(b, ids.vehicleId, ids.clientId)),
  ];
}

export function relatedOfClaim(b: BrokerBook, id: string): Group[] {
  const c = b.claims.find((x) => x.id === id);
  return c === undefined ? [] : relatedOfIds(b, { clientId: c.clientId,
    policyId: c.policyId, vehicleId: c.motor?.vehicleId });
}

export function relatedOfInvoice(b: BrokerBook, id: string): Group[] {
  const i = b.invoices.find((x) => x.id === id);
  if (i === undefined) return [];
  const p = i.policyId === undefined ? undefined
    : b.policies.find((x) => x.id === i.policyId);
  return [
    ...group("client", clientItem(b, i.clientId)),
    ...group("policy", p === undefined ? [] : [policyItem(p)]),
  ];
}

export function relatedOfVehicle(b: BrokerBook, id: string): Group[] {
  const v = b.vehicles.find((x) => x.id === id);
  if (v === undefined) return [];
  return [
    ...group("client", clientItem(b, v.ownerId)),
    ...group("policies", b.policies.filter((p) =>
      p.vehicleIds.includes(v.id)).map(policyItem)),
    ...group("claims", b.claims.filter((c) => c.motor?.vehicleId === v.id)
      .map((c) => claimItem(b, c))),
  ];
}

export function relatedOfQuote(b: BrokerBook, id: string): Group[] {
  const o = b.opportunities.find((x) => x.quoteIds.includes(id));
  if (o === undefined) return [];
  return [
    ...group("client", o.clientId === undefined ? []
      : clientItem(b, o.clientId)),
    ...group("opportunity", [{ key: o.id, ref: oppRef(o),
      title: o.prospectName, sub: o.stage.replace(/_/g, " ") }]),
  ];
}

export function relatedOfDocument(b: BrokerBook, id: string): Group[] {
  const d = b.documents.find((x) => x.id === id);
  if (d === undefined) return [];
  const p = d.policyId === undefined ? undefined
    : b.policies.find((x) => x.id === d.policyId);
  return [
    ...group("client", clientItem(b, d.clientId)),
    ...group("policy", p === undefined ? [] : [policyItem(p)]),
    ...group("vehicle", d.vehicleId === undefined ? []
      : vehicleItem(b, d.vehicleId, d.clientId)),
  ];
}

/**
 * The policy a renewal is about: the client's policy of the
 * opportunity's line that ends first (in force, else any). Null for a
 * prospect with no policy yet.
 */
export function policyOfRenewal(b: BrokerBook, oppId: string)
  : Policy | null {
  const o = b.opportunities.find((x) => x.id === oppId);
  if (o?.clientId === undefined) return null;
  const mine = b.policies.filter((p) => p.clientId === o.clientId &&
    lineOf(p) === o.line);
  const live = mine.filter((p) => p.status === "live" ||
    p.status === "renewal-due");
  const pool = live.length > 0 ? live : mine;
  return [...pool].sort((x, y) => x.end.localeCompare(y.end))[0] ?? null;
}

/** The F0b opportunity of a CRM opportunity id ("b-opp-001"), or null. */
export function oppOfCrm(b: BrokerBook, crmId: string): Opp | null {
  return crmId.startsWith("b-")
    ? b.opportunities.find((o) => `b-${o.id}` === crmId) ?? null : null;
}

/** The opportunity the sales desk makes when a new prospect's quotation
 * is accepted (there is none in the data set before that): the same id
 * rule as the desk's acceptedOppId (crm/issue-accept), written here
 * because nothing outside the crm folder may import it. */
export const deskOppId = (quoteId: string): string =>
  `bq-opp-${quoteId}`;

/** Where that opportunity's page is (the desk's own id, no "b-"). */
export const deskOppHref = (id: string): string =>
  `#/crm/opportunities/${id}`;

/** The opportunities the sales desk holds, from the demo state. */
export const deskOppsOf = (s: { crm: { opps: readonly
  { id: string; name: string; stage: string }[] } }):
  readonly { id: string; name: string; stage: string }[] => s.crm.opps;
