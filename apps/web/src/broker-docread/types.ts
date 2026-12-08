import type { Mark } from "../docread/types";
import type { DocKind } from "./kinds";

/** A note beside a reading. Never a block: the person can go on. */
export type Severity = "note" | "check";
export type Who = "client" | "handler";

export type Rule =
  | "expired" | "expiring" | "name" | "chassis" | "reg-before-start"
  | "new-driver" | "under-25" | "trade-in-year" | "census-dob"
  | "census-duplicate" | "wrong-paper" | "list-duplicate"
  | "home-emirate" | "home-size"
  | "list-chassis" | "schedule-sum" | "unreadable";

export interface Note {
  rule: Rule;
  severity: Severity;
  /** One plain sentence. */
  text: string;
  /** Who should act on it. */
  who: Who;
}

export type Fields = Record<string, string>;

/** What the reader returns for one file. */
export interface BrokerReading {
  kind: DocKind;
  fileName: string;
  /** False when nothing could be read: the person types the fields. */
  ok: boolean;
  fields: Fields;
  /** Keys the paper should carry but the reader did not find. */
  missing: string[];
  notes: Note[];
  confidence: Mark;
  /** How it was read, in words. */
  basis: string;
  /** A sheet: how many rows were read. */
  rows: number;
  /** A location schedule only: its header and rows, to fill a form. */
  table?: { header: readonly string[];
    rows: readonly (readonly string[])[] } | undefined;
}

/** What the checks may compare a reading with. All of it optional. */
export interface CheckCtx {
  /** The demo's today (ISO). Never read from the system clock. */
  today: string;
  /** "motor" adds the driver rules to an Emirates ID. */
  purpose?: "motor" | "health" | "home" | "company" | "other";
  formName?: string;
  formChassis?: string;
  formDob?: string;
  formEmirate?: string;
  /** Square metres the buyer typed for the home. */
  formArea?: number;
  policyStart?: string;
  policyEnd?: string;
  /** Fields of the other papers already read for this person or car. */
  others?: Partial<Record<DocKind, Fields>>;
}

export interface FileIn { name: string; mime: string; bytes: Uint8Array }
