import type { CrmAction, IssueAction } from "./actions";
import type { CrmHost } from "./state";
import {
  certificateNumber, invoiceNumber, policyNumber, stepOf, acceptedQuote,
  quoteSplitFils, type Placement,
} from "./issue-logic";
import { healthLead, healthSale } from "./broker-health";
import { acceptOnDesk, unacceptOnDesk } from "./issue-accept";
import { followUpOnDesk, linkQuotation } from "./issue-link";
import { funnelLead, funnelPaid } from "./funnel-steps";
import { resolveTemplate } from "./templates";
import { world } from "./world";

/**
 * Binding and issue (W3), as CRM steps that compose the CRM's own
 * actions (attach, move, save), so the template's gates and the
 * renewal rule apply and the seat rules are the CRM's. Placements live
 * in the CRM state (`placements`, empty for the bank). A refused step
 * returns the same state. Demo: no insurer system is called.
 */
type Reduce = <S extends CrmHost>(s: S, a: CrmAction) => S;
type Of<T extends IssueAction["type"]> = Extract<IssueAction,
  { type: T }>;

const isDay = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s);
const placementsOf = (s: CrmHost): readonly Placement[] =>
  s.crm.placements ?? [];
const stageOf = (s: CrmHost, id: string): string | undefined =>
  world(s.crm).opps.find((o) => o.id === id)?.stage;
const withPlacements = <S extends CrmHost>(s: S, p: Placement[]): S =>
  ({ ...s, crm: { ...s.crm, placements: p } });

/** Place an accepted quotation: attach the client's acceptance, move
 * the opportunity to binding, record the placement. */
function place<S extends CrmHost>(s: S, a: Of<"crm-broker-place">,
  reduce: Reduce): S {
  const w = world(s.crm);
  const opp = w.opps.find((o) => o.id === a.oppId);
  const q = acceptedQuote(w, a.oppId);
  const all = placementsOf(s);
  if (opp === undefined || q === undefined || a.insurerId === "" ||
    all.some((x) => x.oppId === a.oppId)) return s;
  let next: S = s;
  if (opp.stage !== "binding") {
    if (opp.stage !== "quote-comparison") return s;
    const c = { by: a.by, on: a.on };
    next = reduce(next, { type: "crm-attach", recordKind: "opportunity",
      recordId: opp.id, kind: "client-acceptance",
      name: `Client acceptance, ${q.ref}.pdf`, ...c });
    next = reduce(next, { type: "crm-opp-move", id: opp.id,
      stage: "binding", lostReason: "", ...c });
    if (stageOf(next, opp.id) !== "binding") return s;
  }
  const split = quoteSplitFils(q, resolveTemplate(s.crm).quote.vatPercent);
  const row: Placement = { id: `b-plc-${all.length + 1}`, oppId: opp.id,
    quoteId: q.id, insurerId: a.insurerId, placedOn: a.on,
    placedBy: a.by, confirmedOn: null, policyNo: null, issuedOn: null,
    issuedBy: null,
    paidOn: null, invoiceNo: null, certificateNo: null,
    totalFils: split.total, netFils: split.net, vatFils: split.vat,
    offerType: opp.offerType, companyId: opp.companyId };
  return withPlacements(next, [...all, row]);
}

/** Issue the policy number: write it on the opportunity and move it to
 * issued (the CRM then starts the renewal). */
function issue<S extends CrmHost>(s: S, a: Of<"crm-broker-issue">,
  reduce: Reduce): S {
  const all = placementsOf(s);
  const x = all.find((y) => y.id === a.id);
  const opp = x === undefined ? undefined
    : world(s.crm).opps.find((o) => o.id === x.oppId);
  if (x === undefined || opp === undefined || stepOf(x) !== "cover-confirmed" ||
    a.insurer === "") return s;
  const no = policyNumber(opp.offerType, a.on,
    1 + all.filter((y) => y.policyNo !== null).length);
  const c = { by: a.by, on: a.on };
  let next: S = reduce(s, { type: "crm-opp-save", opp: {
    id: opp.id, name: opp.name, companyId: opp.companyId,
    contactId: opp.contactId, offerType: opp.offerType, value: opp.value,
    closeBy: opp.closeBy, note: opp.note, termMonths: opp.termMonths,
    values: { ...opp.values, "policy-number": no, insurer: a.insurer } },
  ...c });
  next = reduce(next, { type: "crm-attach", recordKind: "opportunity",
    recordId: opp.id, kind: "policy-schedule",
    name: `Policy schedule, ${no}.pdf`, ...c });
  next = reduce(next, { type: "crm-opp-move", id: opp.id,
    stage: "issued", lostReason: "", ...c });
  if (stageOf(next, opp.id) !== "issued") return s;
  return withPlacements(next, all.map((y) => y.id !== x.id ? y : { ...y,
    policyNo: no, issuedOn: a.on, issuedBy: a.by }));
}

function confirm<S extends CrmHost>(s: S, a: Of<"crm-broker-confirm">): S {
  const all = placementsOf(s);
  const x = all.find((y) => y.id === a.id);
  if (x === undefined || stepOf(x) !== "placing") return s;
  return withPlacements(s, all.map((y) => y.id !== x.id ? y
    : { ...y, confirmedOn: a.on }));
}

function paid<S extends CrmHost>(s: S, a: Of<"crm-broker-paid">): S {
  const all = placementsOf(s);
  const x = all.find((y) => y.id === a.id);
  if (x === undefined || stepOf(x) !== "issued" ||
    x.paidOn !== null) return s;
  const n = (f: (y: Placement) => string | null): number =>
    1 + all.filter((y) => f(y) !== null).length;
  return withPlacements(s, all.map((y) => y.id !== x.id ? y : { ...y,
    paidOn: a.on, invoiceNo: invoiceNumber(n((z) => z.invoiceNo)),
    certificateNo: certificateNumber(n((z) => z.certificateNo)) }));
}

export const isIssue = (a: CrmAction): a is IssueAction =>
  a.type === "crm-broker-place" || a.type === "crm-broker-confirm" ||
  a.type === "crm-broker-issue" || a.type === "crm-broker-paid" ||
  a.type === "broker-desk-accept" || a.type === "broker-desk-unaccept" ||
  a.type === "broker-desk-link" || a.type === "broker-desk-follow-up" ||
  a.type === "broker-funnel-lead" || a.type === "broker-funnel-paid" ||
  a.type === "broker-health-lead" || a.type === "broker-health-sale";

/** The seat is the CRM's: only a manager or a rep may work (checked by
 * the CRM steps themselves; `paid` is checked here too). */
export function reduceIssue<S extends CrmHost>(s: S, a: IssueAction,
  reduce: Reduce, mayWork: boolean): S {
  // A visitor of the public journey has no seat: the two funnel steps
  // are the desk's own and are let through by name (crm/state.ts).
  const open = a.type === "broker-funnel-lead" ||
    a.type === "broker-funnel-paid";
  if (!(mayWork || open) || a.by === "" || !isDay(a.on) ||
    s.crm.sector !== "broker") return s;
  switch (a.type) {
    case "broker-funnel-lead": return funnelLead(s, a);
    case "broker-funnel-paid": return funnelPaid(s, a);
    case "broker-health-lead": return healthLead(s, a, reduce);
    case "broker-health-sale": return healthSale(s, a, reduce);
    case "crm-broker-place": return place(s, a, reduce);
    case "crm-broker-confirm": return confirm(s, a);
    case "crm-broker-issue": return issue(s, a, reduce);
    case "crm-broker-paid": return paid(s, a);
    case "broker-desk-accept": return acceptOnDesk(s, a, reduce);
    case "broker-desk-unaccept": return unacceptOnDesk(s, a);
    case "broker-desk-link": return linkQuotation(s, a, reduce);
    case "broker-desk-follow-up": return followUpOnDesk(s, a);
  }
}
