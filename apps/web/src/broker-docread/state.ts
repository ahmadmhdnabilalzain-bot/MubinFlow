import type { Role } from "../demo/state";
import type { Mark } from "../docread/types";
import type { DocKind } from "./kinds";
import type { Fields, Note } from "./types";

/**
 * The papers read and put on a client's file (session DOC2). One slice
 * in the demo store, append-only like the other slices: a reading is
 * saved with its notes, who saved it (their role) and the demo's date.
 * No file is kept, only what was read: the bytes live for the length
 * of the reading and no longer.
 */
export interface SavedReading {
  id: number;
  kind: DocKind;
  /** The client whose file it is; null when it belongs to no one yet. */
  subject: string | null;
  fileName: string;
  fields: Fields;
  notes: Note[];
  confidence: Mark;
  role: Role;
  on: string;
}

export interface DocReadSlice {
  brokerDocReads: SavedReading[];
  brokerNextDocRead: number;
}

export type DocReadAction =
  | { type: "broker-docread-save"; reading: Omit<SavedReading, "id"> };

export const DOCREAD_INITIAL: DocReadSlice = { brokerDocReads: [],
  brokerNextDocRead: 1 };

export function reduceDocRead<S extends DocReadSlice>(s: S,
  a: DocReadAction): S {
  return { ...s, brokerNextDocRead: s.brokerNextDocRead + 1,
    brokerDocReads: [{ ...a.reading, id: s.brokerNextDocRead },
      ...s.brokerDocReads] };
}

/** Saved readings of one client, newest first. */
export const readingsOf = (s: DocReadSlice, clientId: string | null)
  : SavedReading[] => s.brokerDocReads.filter((r) => r.subject === clientId);

/** The notes that say "worth checking", with the paper they are on. */
export const openChecks = (s: DocReadSlice, clientId: string)
  : { reading: SavedReading; note: Note }[] =>
  readingsOf(s, clientId).flatMap((reading) => reading.notes
    .filter((n) => n.severity === "check").map((note) => ({ reading,
      note })));
