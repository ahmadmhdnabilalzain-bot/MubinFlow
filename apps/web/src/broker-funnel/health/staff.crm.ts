import type { CrmAction } from "../../crm/actions";
import type { CrmHost } from "../../crm/state";
import { reduceCrm } from "../../crm/state";
import { world } from "../../crm/world";

/**
 * The staff side of an online purchase, told as one story through the
 * CRM's own steps (the same reducers the desk uses, so every rule and
 * gate applies): lead with the source "Online quote", opportunity,
 * proposal form, quotation sent and accepted, placement, and (when the
 * declaration has no "yes") the insurer's reply, the policy number and
 * the premium paid. A "yes" stops at the placement and leaves the
 * handler the task "Send the declaration to the insurer". Pure over the
 * state it is given; a refused step leaves the story where it was.
 */

/** The producer seat that owns an online lead (broker-seed SLOT_EMP). */
export const DESK_OWNER = "emp-017";

/** The CRM's lead source id for an online quote (template, broker). */
export const ONLINE_SOURCE = "online-quote";

/** Acting as the sales desk: the visitor has no seat, the story does. */
const asDesk = <S extends CrmHost>(s: S): S => ({ ...s, role: "gm",
  seatGrants: [], readOnly: false, clientId: null });

const same = <S extends CrmHost>(host: S, back: S): S =>
  ({ ...back, role: host.role, seatGrants: host.seatGrants,
    readOnly: host.readOnly, clientId: host.clientId ?? null });

type Pick1<T extends CrmAction["type"]> = Extract<CrmAction,
  { type: T }>;

export interface LeadFacts {
  name: string;
  email: string;
  phone: string;
  offerType: string;
  /** The template's emirate value: dubai, abu-dhabi or sharjah. */
  emirate: string;
  campaignId: string | null;
  note: string;
  on: string;
}

/** A refused step leaves the same state object; null says so. */
function run<S extends CrmHost>(s: S, a: CrmAction): S | null {
  const out = reduceCrm(s, a);
  return out === s ? null : out;
}

const idsOf = (xs: readonly { id: string }[]): Set<string> =>
  new Set(xs.map((x) => x.id));

/** The new row's id after a save that made one. */
function madeOf<S extends CrmHost>(before: S, after: S,
  pick: (s: S) => readonly { id: string }[]): string | null {
  const had = idsOf(pick(before));
  return pick(after).find((x) => !had.has(x.id))?.id ?? null;
}

const leads = (s: CrmHost) => world(s.crm).leads;
const opps = (s: CrmHost) => world(s.crm).opps;
const acts = (s: CrmHost) => world(s.crm).activities;
const quotes = (s: CrmHost) => world(s.crm).quotes;

export interface Captured<S> {
  s: S;
  leadId: string | null;
  followUpId: string | null;
}

/** An unfinished quote: the lead (once per person) and one follow-up. */
export function captureLead<S extends CrmHost>(state: S,
  f: LeadFacts, known: { leadId: string | null;
    followUpId: string | null }): Captured<S> {
  if (known.leadId !== null) return { s: state, ...known };
  const host = asDesk(state);
  const lead: Pick1<"crm-lead-save"> = { type: "crm-lead-save", by:
    DESK_OWNER, on: f.on, lead: { id: "", name: f.name,
      contactName: f.name, email: f.email, phone: f.phone,
      source: ONLINE_SOURCE, offerType: f.offerType,
      values: { emirate: f.emirate }, note: f.note } };
  const a = run(host, lead);
  if (a === null) return { s: state, leadId: null, followUpId: null };
  const leadId = madeOf(host, a, leads);
  if (leadId === null) return { s: state, leadId: null, followUpId: null };
  const b = run(a, { type: "crm-activity-add", by: DESK_OWNER, on: f.on,
    activity: { type: "follow-up", kind: "task",
      subject: `Follow up the unfinished online quote: ${f.name}`,
      note: f.note, recordKind: "lead", recordId: leadId,
      owner: DESK_OWNER, due: f.on } });
  const out = b ?? a;
  return { s: same(state, out), leadId, followUpId: b === null ? null
    : madeOf(a, b, acts) };
}

export interface SellFacts extends LeadFacts {
  leadId: string | null;
  followUpId: string | null;
  insurerId: string;
  insurerName: string;
  planName: string;
  netFils: number;
  totalFils: number;
  review: boolean;
}

export interface Sold<S> {
  s: S;
  leadId: string | null;
  oppId: string | null;
  placementId: string | null;
  policyNo: string | null;
}

/** The whole staff story of one purchase. Falls back to what was done
 * so far when a step is refused (the sale itself is still kept). */
export function sellOnline<S extends CrmHost>(state: S,
  f: SellFacts): Sold<S> {
  const cap = captureLead(state, f, { leadId: f.leadId,
    followUpId: f.followUpId });
  let cur = asDesk(cap.s);
  const fail = (): Sold<S> => ({ s: same(state, cur), leadId: cap.leadId,
    oppId: null, placementId: null, policyNo: null });
  const by = DESK_OWNER;
  const on = f.on;
  const go = (a: CrmAction): boolean => {
    const out = run(cur, a);
    if (out === null) return false;
    cur = out;
    return true;
  };
  if (cap.leadId === null) return fail();
  if (cap.followUpId !== null) {
    go({ type: "crm-activity-done", id: cap.followUpId, by, on });
  }
  const before = cur;
  if (!go({ type: "crm-lead-convert", id: cap.leadId, by, on,
    oppName: `${f.name}: ${f.planName} (online)`, value: f.totalFils,
    closeBy: on })) return fail();
  const oppId = leads(cur).find((l) => l.id === cap.leadId)?.oppId ??
    madeOf(before, cur, opps);
  if (oppId === null || oppId === undefined) return fail();
  const ok = go({ type: "crm-attach", recordKind: "opportunity",
    recordId: oppId, kind: "proposal-form", by, on,
    name: "Proposal form, online health journey.pdf" })
    && go({ type: "crm-opp-move", id: oppId, stage: "risk-assessment",
      lostReason: "", by, on })
    && go({ type: "crm-opp-move", id: oppId, stage: "insurer-submission",
      lostReason: "", by, on })
    && go({ type: "crm-attach", recordKind: "opportunity",
      recordId: oppId, kind: "panel-quotation", by, on,
      name: "Insurer panel quotation, online health journey.pdf" })
    && go({ type: "crm-opp-move", id: oppId, stage: "quote-comparison",
      lostReason: "", by, on });
  if (!ok) return { ...fail(), oppId };
  const mid = cur;
  if (!go({ type: "crm-quote-save", by, on, quote: { id: "", oppId,
    validUntil: "", note: "Bought online.",
    lines: [{ offerType: f.offerType, qtyMilli: 1000,
      description: `${f.insurerName}: ${f.planName}`, unit: f.netFils,
      discountBp: 0 }] } })) return { ...fail(), oppId };
  const qid = madeOf(mid, cur, quotes);
  if (qid === null) return { ...fail(), oppId };
  const sent = go({ type: "crm-quote-submit", id: qid, by, on })
    && go({ type: "crm-quote-send", id: qid, by, on })
    && go({ type: "crm-quote-answer", id: qid, verdict: "accepted", by,
      on })
    && go({ type: "crm-broker-place", oppId, insurerId: f.insurerId, by,
      on });
  const placement = (cur.crm.placements ?? []).find((p) => p.oppId === oppId);
  if (!sent || placement === undefined) return { ...fail(), oppId };
  if (f.review) {
    go({ type: "crm-activity-add", by, on, activity: { type: "insurer-chase",
      kind: "task", subject: `Send the declaration to the insurer: ${
        f.name}`, note: "A health declaration answer was yes. Policy is " +
        "with the insurer for review.", recordKind: "opportunity",
      recordId: oppId, owner: by, due: on } });
    return { s: same(state, cur), leadId: cap.leadId, oppId,
      placementId: placement.id, policyNo: null };
  }
  go({ type: "crm-broker-confirm", id: placement.id, by, on });
  go({ type: "crm-broker-issue", id: placement.id, insurer: f.insurerName,
    by, on });
  go({ type: "crm-broker-paid", id: placement.id, by, on });
  const done = (cur.crm.placements ?? []).find((p) => p.id === placement.id);
  return { s: same(state, cur), leadId: cap.leadId, oppId,
    placementId: placement.id, policyNo: done?.policyNo ?? null };
}
