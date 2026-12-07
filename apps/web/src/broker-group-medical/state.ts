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

export type BrokerGmAction =
  | { type: "broker-gm-add"; member: GmAdded; endorsement:
    Omit<GmEndorsement, "id" | "undone"> }
  | { type: "broker-gm-leave"; endorsement:
    Omit<GmEndorsement, "id" | "undone"> }
  | { type: "broker-gm-undo"; id: string }
  | { type: "broker-gm-upload"; upload: Omit<GmUpload, "id" | "undone">;
    members: GmAdded[];
    endorsements: Omit<GmEndorsement, "id" | "undone" | "batchId">[] }
  | { type: "broker-gm-upload-undo"; id: string };

const eid = (n: number): string => `bgm-end-${String(n).padStart(3, "0")}`;
const uid = (n: number): string => `bgm-up-${String(n).padStart(3, "0")}`;

export function reduceBrokerGm<S extends BrokerGmSlice>(s: S,
  a: BrokerGmAction): S {
  switch (a.type) {
    case "broker-gm-add": {
      const e = { ...a.endorsement, id: eid(s.nextGmEndorsement),
        undone: false };
      return { ...s, gmAdded: [...s.gmAdded, a.member],
        gmEndorsements: [e, ...s.gmEndorsements],
        nextGmEndorsement: s.nextGmEndorsement + 1 };
    }
    case "broker-gm-leave": {
      const open = s.gmEndorsements.some((e) => !e.undone &&
        e.kind === "deletion" && e.subjectId === a.endorsement.subjectId);
      if (open) return s;
      const e = { ...a.endorsement, id: eid(s.nextGmEndorsement),
        undone: false };
      return { ...s, gmEndorsements: [e, ...s.gmEndorsements],
        nextGmEndorsement: s.nextGmEndorsement + 1 };
    }
    case "broker-gm-undo":
      return { ...s, gmEndorsements: s.gmEndorsements.map((e) =>
        e.id === a.id ? { ...e, undone: true } : e) };
    case "broker-gm-upload": {
      const id = uid(s.nextGmUpload);
      const first = s.nextGmEndorsement;
      const list = a.endorsements.map((e, i) => ({ ...e, batchId: id,
        id: eid(first + i), undone: false }));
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
