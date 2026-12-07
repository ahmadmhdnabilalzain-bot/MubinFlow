import type { CarForm } from "./types";
import { fromCard, fromDealer, fromTest, sampleFor } from "./samples";

/**
 * The one door the journey reads an uploaded paper through. Today it
 * is the SAMPLE reading ("Demo: documents are read from sample files");
 * a shared document reader can be plugged in by replacing `READER`
 * only. Each read gives the fields it found; `notes` are non-blocking
 * remarks for the handler (never a reason to stop the visitor).
 */
export type PaperKind = "card" | "test" | "dealer";

export interface Reading {
  fields: Partial<CarForm>;
  notes: readonly string[];
}

export interface PaperReader {
  read(kind: PaperKind, turn: number, year: number): Reading;
}

export const SAMPLE_READER: PaperReader = {
  read(kind, turn, year) {
    const c = sampleFor(turn);
    const fields = kind === "card" ? fromCard(c)
      : kind === "test" ? fromTest(c) : fromDealer(c, year);
    return { fields, notes: [] };
  },
};

export const READER: PaperReader = SAMPLE_READER;
