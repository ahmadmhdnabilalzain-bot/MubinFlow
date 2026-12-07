import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import type { AgeBand, Emirate } from "./source";

/**
 * Group medical changes made in the demo (broker module). One slice in
 * the demo store, append only: every endorsement names who raised it,
 * their role and the demo's date, and has an undo that marks it undone
 * (the trail keeps both). Nothing is sent to an insurer: an endorsement
 * is a request the broker records and works out here.
 */
export interface GmStamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export type GmKind = "addition" | "newborn" | "deletion";

/** A member added in the demo (a joiner, a newborn or an upload row). */
export interface GmAdded {
  id: string;
  companyId: string;
  policyId: string;
  name: string;
  relation: "employee" | "spouse" | "child";
  dependantOfId?: string;
  gender: "female" | "male";
  dob: string;
  ageBand: AgeBand;
  emiratesId: string;
  emirate: Emirate;
  visaExpiry: string;
  joinedOn: string;
  annualPremiumFils: Fils;
}

/** The figures an endorsement was worked from (all in fils). */
export interface GmFigures {
  annualFils: Fils;
  daysRemaining: number;
  termDays: number;
  proRataFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
}

/** The shared states of a group medical endorsement (BROKER-STATES):
 * requested, sent to the insurer, confirmed, invoiced (a charge) or
 * credited (a refund), then applied. The insurer is a simulated outside
 * system: its reply is a step of its own. */
export type GmStatus = "requested" | "sent-to-insurer" | "confirmed" |
  "invoiced" | "credited" | "applied";

/** One step on an endorsement's trail: the state it reached, who took
 * it and the demo's day. */
export interface GmStep extends GmStamp { status: GmStatus }

/** The next state, given the endorsement's total (a credit is
 * negative). Null once applied. */
export function nextStatus(status: GmStatus, totalFils: Fils)
  : GmStatus | null {
  switch (status) {
    case "requested": return "sent-to-insurer";
    case "sent-to-insurer": return "confirmed";
    case "confirmed": return totalFils < 0n ? "credited" : "invoiced";
    case "invoiced":
    case "credited": return "applied";
    case "applied": return null;
  }
}

export interface GmEndorsement extends GmStamp, GmFigures {
  id: string;
  companyId: string;
  policyId: string;
  kind: GmKind;
  effectiveOn: string;
  subjectId: string;
  subjectName: string;
  /** Set when the endorsement came from a census upload. */
  batchId?: string;
  status: GmStatus;
  /** The company contact who asked for it in the client app, when the
   * company raised it (the staff page reads "Requested by the
   * company"); absent when the broker's own staff raised it. */
  requestedBy?: string;
  /** Every state it has been in, oldest first. */
  trail: GmStep[];
  undone: boolean;
}

export interface GmUpload extends GmStamp {
  id: string;
  companyId: string;
  fileName: string;
  rows: number;
  undone: boolean;
}

export interface BrokerGmSlice {
  /** Members added in the demo, oldest first. */
  gmAdded: GmAdded[];
  /** Endorsements raised in the demo, newest first. */
  gmEndorsements: GmEndorsement[];
  /** Applied census uploads, newest first. */
  gmUploads: GmUpload[];
  nextGmEndorsement: number;
  nextGmUpload: number;
}

export const BROKER_GM_INITIAL: BrokerGmSlice = { gmAdded: [],
  gmEndorsements: [], gmUploads: [], nextGmEndorsement: 1,
  nextGmUpload: 1 };

/** What the builders give the reducer: the id, the status and the
 * trail are set here, so every endorsement starts at "requested". */
export type GmBody = Omit<GmEndorsement, "id" | "undone" | "batchId" |
  "status" | "trail">;

export type BrokerGmAction =
  | { type: "broker-gm-add"; member: GmAdded; endorsement: GmBody }
  | { type: "broker-gm-leave"; endorsement: GmBody }
  | { type: "broker-gm-undo"; id: string }
  | { type: "broker-gm-advance"; id: string; to: GmStatus; step: GmStamp }
  | { type: "broker-gm-upload"; upload: Omit<GmUpload, "id" | "undone">;
    members: GmAdded[]; endorsements: GmBody[] }
  | { type: "broker-gm-upload-undo"; id: string };

/** Once a charge or credit is in the accounts it is not undone here. */
const UNDOABLE: readonly GmStatus[] = ["requested", "sent-to-insurer",
  "confirmed"];

const eid = (n: number): string => `bgm-end-${String(n).padStart(3, "0")}`;
const uid = (n: number): string => `bgm-up-${String(n).padStart(3, "0")}`;

const fresh = (b: GmBody, id: string): GmEndorsement => ({ ...b, id,
  status: "requested", trail: [{ by: b.by, role: b.role, on: b.on,
    status: "requested" }], undone: false });

export function reduceBrokerGm<S extends BrokerGmSlice>(s: S,
  a: BrokerGmAction): S {
  switch (a.type) {
    case "broker-gm-add": {
      const e = fresh(a.endorsement, eid(s.nextGmEndorsement));
      return { ...s, gmAdded: [...s.gmAdded, a.member],
        gmEndorsements: [e, ...s.gmEndorsements],
        nextGmEndorsement: s.nextGmEndorsement + 1 };
    }
    case "broker-gm-leave": {
      const open = s.gmEndorsements.some((e) => !e.undone &&
        e.kind === "deletion" && e.subjectId === a.endorsement.subjectId);
      if (open) return s;
      const e = fresh(a.endorsement, eid(s.nextGmEndorsement));
      return { ...s, gmEndorsements: [e, ...s.gmEndorsements],
        nextGmEndorsement: s.nextGmEndorsement + 1 };
    }
    case "broker-gm-undo":
      return { ...s, gmEndorsements: s.gmEndorsements.map((e) =>
        e.id === a.id && UNDOABLE.includes(e.status)
          ? { ...e, undone: true } : e) };
    case "broker-gm-advance":
      return { ...s, gmEndorsements: s.gmEndorsements.map((e) =>
        e.id === a.id && !e.undone &&
          nextStatus(e.status, e.totalFils) === a.to
          ? { ...e, status: a.to, trail: [...e.trail,
            { ...a.step, status: a.to }] } : e) };
    case "broker-gm-upload": {
      const id = uid(s.nextGmUpload);
      const first = s.nextGmEndorsement;
      const list = a.endorsements.map((e, i) => ({
        ...fresh(e, eid(first + i)), batchId: id }));
      return { ...s, gmAdded: [...s.gmAdded, ...a.members],
        gmEndorsements: [...[...list].reverse(), ...s.gmEndorsements],
        gmUploads: [{ ...a.upload, id, undone: false }, ...s.gmUploads],
        nextGmEndorsement: first + list.length,
        nextGmUpload: s.nextGmUpload + 1 };
    }
    case "broker-gm-upload-undo":
      return { ...s, gmUploads: s.gmUploads.map((u) =>
        u.id === a.id ? { ...u, undone: true } : u),
      gmEndorsements: s.gmEndorsements.map((e) =>
        e.batchId === a.id ? { ...e, undone: true } : e) };
  }
}
