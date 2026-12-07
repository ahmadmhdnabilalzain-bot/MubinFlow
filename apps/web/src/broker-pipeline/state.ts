import { reduceCrm } from "../crm/state";
import { resolveTemplate } from "../crm/templates";
import { world } from "../crm/world";
import type { DemoState } from "../demo/state";
import {
  acceptedQuote, certificateNumber, invoiceNumber, policyNumber,
  quoteTotalFils, stepOf, type Placement,
} from "./logic";

export interface PipelineState {
  placements: Placement[];
  /** Counter for placement ids, made in the reducer so a replay is
   * sound. Policy, invoice and certificate numbers count what exists. */
  next: number;
}

export interface BrokerPipelineSlice { brokerPipeline: PipelineState }

export const BROKER_PIPELINE_INITIAL: BrokerPipelineSlice = {
  brokerPipeline: { placements: [], next: 1 } };

export type BrokerPipelineAction =
  | { type: "broker-pipeline-place"; oppId: string; insurerId: string;
    by: string; on: string }
  | { type: "broker-pipeline-issue"; id: string; by: string; on: string }
  /** The premium is paid: W9b's paid-link event dispatches this too. */
  | { type: "broker-pipeline-paid"; id: string; by: string; on: string };

export const BROKER_PIPELINE_TYPES = {
  "broker-pipeline-place": true, "broker-pipeline-issue": true,
  "broker-pipeline-paid": true } as const;

const isDay = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Place an accepted quotation: attach the client's acceptance, move
 * the opportunity to binding, record the placement. */
function place(s: DemoState, a: Extract<BrokerPipelineAction,
  { type: "broker-pipeline-place" }>): DemoState {
  const p = s.brokerPipeline;
  const w = world(s.crm);
  const opp = w.opps.find((o) => o.id === a.oppId);
  const q = acceptedQuote(w, a.oppId);
  if (opp === undefined || q === undefined || a.insurerId === "" ||
    p.placements.some((x) => x.oppId === a.oppId)) return s;
  let next: DemoState = s;
  if (opp.stage !== "binding") {
    if (opp.stage !== "quote-comparison") return s;
    const c = { by: a.by, on: a.on };
    next = reduceCrm(next, { type: "crm-attach", recordKind: "opportunity",
      recordId: opp.id, kind: "client-acceptance",
      name: `Client acceptance, ${q.ref}.pdf`, ...c });
    next = reduceCrm(next, { type: "crm-opp-move", id: opp.id,
      stage: "binding", lostReason: "", ...c });
    if (world(next.crm).opps.find((o) => o.id === opp.id)?.stage !==
      "binding") return s;
  }
  const vat = resolveTemplate(s.crm).quote.vatPercent;
  const row: Placement = { id: `b-plc-${p.next}`, oppId: opp.id,
    quoteId: q.id, insurerId: a.insurerId, placedOn: a.on,
    placedBy: a.by, policyNo: null, issuedOn: null, issuedBy: null,
    paidOn: null, invoiceNo: null, certificateNo: null,
    totalFils: quoteTotalFils(q, vat) };
  return { ...next, brokerPipeline: { placements: [...p.placements, row],
    next: p.next + 1 } };
}

/** Issue the policy number: write it on the opportunity and move it to
 * issued (the CRM then starts the renewal). */
function issue(s: DemoState, a: Extract<BrokerPipelineAction,
  { type: "broker-pipeline-issue" }>, insurer: string): DemoState {
  const p = s.brokerPipeline;
  const x = p.placements.find((y) => y.id === a.id);
  if (x === undefined || stepOf(x) !== "placed") return s;
  const w = world(s.crm);
  const opp = w.opps.find((o) => o.id === x.oppId);
  if (opp === undefined) return s;
  const no = policyNumber(opp.offerType, a.on, 1 +
    p.placements.filter((y) => y.policyNo !== null).length);
  const c = { by: a.by, on: a.on };
  let next: DemoState = reduceCrm(s, { type: "crm-opp-save", opp: {
    id: opp.id, name: opp.name, companyId: opp.companyId,
    contactId: opp.contactId, offerType: opp.offerType,
    value: opp.value, closeBy: opp.closeBy, note: opp.note,
    termMonths: opp.termMonths, values: { ...opp.values,
      "policy-number": no, insurer } }, ...c });
  next = reduceCrm(next, { type: "crm-attach", recordKind: "opportunity",
    recordId: opp.id, kind: "policy-schedule",
    name: `Policy schedule, ${no}.pdf`, ...c });
  next = reduceCrm(next, { type: "crm-opp-move", id: opp.id,
    stage: "issued", lostReason: "", ...c });
  if (world(next.crm).opps.find((o) => o.id === opp.id)?.stage !==
    "issued") return s;
  return { ...next, brokerPipeline: { next: p.next,
    placements: p.placements.map((y) => y.id !== x.id ? y : { ...y,
      policyNo: no, issuedOn: a.on, issuedBy: a.by }) } };
}

function paid(s: DemoState, a: Extract<BrokerPipelineAction,
  { type: "broker-pipeline-paid" }>): DemoState {
  const p = s.brokerPipeline;
  const x = p.placements.find((y) => y.id === a.id);
  if (x === undefined || stepOf(x) !== "issued") return s;
  return { ...s, brokerPipeline: { next: p.next,
    placements: p.placements.map((y) => y.id !== x.id ? y : { ...y,
      paidOn: a.on, invoiceNo: invoiceNumber(1 + p.placements.filter(
        (y) => y.invoiceNo !== null).length),
      certificateNo: certificateNumber(1 + p.placements.filter(
        (y) => y.certificateNo !== null).length) }) } };
}

/** The insurer's name is data the screen has; the reducer takes it from
 * the caller through the placement's insurer id and the F0b list. */
export function reduceBrokerPipeline(s: DemoState,
  a: BrokerPipelineAction, insurerName: (id: string) => string): DemoState {
  if (a.by === "" || !isDay(a.on)) return s;
  switch (a.type) {
    case "broker-pipeline-place": return place(s, a);
    case "broker-pipeline-issue": {
      const x = s.brokerPipeline.placements.find((y) => y.id === a.id);
      return issue(s, a, insurerName(x?.insurerId ?? ""));
    }
    case "broker-pipeline-paid": return paid(s, a);
  }
}
