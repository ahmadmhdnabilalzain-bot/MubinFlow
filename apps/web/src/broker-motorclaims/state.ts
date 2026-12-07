import type {
  ClaimRequest, ClaimRoute, FaultLabel, Milestone, PhotoAngle,
} from "../motorclaims";

/**
 * Motor claims, intake and garage repair (broker module
 * `broker-motorclaims`). One slice in the demo store: a claim's working
 * record, kept whole. The pure steps that change it live in flow.ts;
 * the reducer only stores what a step worked out, so every rule is
 * unit tested without the store. Nothing here holds money: the screens
 * read amounts from the broker data set.
 */
export type Channel = "whatsapp" | "garage" | "insurer";

/** A message the demo "sent" (simulated): never a real message. */
export interface SentMessage {
  id: string;
  channel: Channel;
  to: string;
  text: string;
  /** Time of day, "HH:MM", from the claim's step counter. */
  at: string;
}

/** The four facts the police report reader finds. */
export interface ReportRead {
  date: string;
  reportNumber: string;
  plate: string;
  fault: FaultLabel;
}

export type ReportField = keyof ReportRead;

/** What happened, in the client's words (from the app). */
export interface Account {
  what: string;
  /** ISO date of the accident. */
  on: string;
  place: string;
}

export interface McCase {
  /** The data set's claim id, or "mc-<n>" for a claim started here. */
  id: string;
  claimNo: string;
  policyId: string;
  request: ClaimRequest;
  /** What the reader found, or null until the handler runs it. */
  report: ReportRead | null;
  /** Fields the handler has confirmed, by name. */
  confirmed: Partial<Record<ReportField, true>>;
  /** Photo angle to the time it was taken ("HH:MM"). */
  photos: Partial<Record<PhotoAngle, string>>;
  route: ClaimRoute | null;
  routeReason: string;
  handlerNotes: string[];
  submittedOn: string | null;
  garageId: string | null;
  truckAt: string | null;
  slot: { on: string; time: string } | null;
  milestone: Milestone | null;
  outbox: SentMessage[];
  /** The garage claim was closed after the car was collected. */
  closed: { on: string; at: string } | null;
  /** Steps taken here: the order of the stamps above. */
  tick: number;
  /** The demo clock as "HH:MM" when the record was made: no stamp
   * here passes it (flow.ts `stampOf`). */
  clock: string;
  /** What the client says happened, when they started the claim. */
  account?: Account | undefined;
  /** True when the client submitted it from the app: the handler
   * confirms the report and routes it next. */
  fromClient?: boolean | undefined;
}

export type McStep =
  | "started" | "request" | "report-read" | "field-confirmed"
  | "photo-added" | "photo-removed" | "account-saved" | "submitted"
  | "garage-chosen" | "truck-requested" | "slot-chosen" | "milestone"
  | "closed";

export interface BrokerMcSlice {
  /** Claim id to its working record. Only claims touched here are in. */
  brokerMc: { cases: Record<string, McCase>; nextNo: number };
}

export type BrokerMcAction = {
  type: "brokermc-step";
  step: McStep;
  /** The whole record after the step, worked out by flow.ts. */
  next: McCase;
  /** One plain line for the audit trail: never a name or an amount. */
  what: string;
};

export const BROKERMC_INITIAL: BrokerMcSlice = {
  brokerMc: { cases: {}, nextNo: 1 },
};

export function reduceBrokerMc<S extends BrokerMcSlice>(s: S,
  a: BrokerMcAction): S {
  const { cases, nextNo } = s.brokerMc;
  const isNew = cases[a.next.id] === undefined && a.step === "started";
  return { ...s, brokerMc: { cases: { ...cases, [a.next.id]: a.next },
    nextNo: isNew ? nextNo + 1 : nextNo } };
}
