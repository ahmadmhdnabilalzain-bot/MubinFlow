import type { BrokerBook, ConsentRecord } from "./source";
import {
  consentFor, noteFromRecord, STORED_PURPOSES, type ConsentNote,
  type ConsentStatus, type PurposeState, type StoredPurpose,
} from "./model";

/**
 * The one consent store the broker edition reads (broker edition, W11).
 * The data set's answers are the seed; the answers recorded in this
 * session are laid over them. The consent page, Client 360 and the
 * messages page all read through `consentSnapshot`, so a change on one
 * is the same change on every other. Pure: no React, no clock.
 */

/** Every answer: the data set's, then the ones recorded here. */
export const consentNotes = (seed: readonly ConsentRecord[],
  added: readonly ConsentNote[]): ConsentNote[] =>
  [...seed.map(noteFromRecord), ...added];

/** What is in force for one client, per kind of answer. */
export type ConsentSnapshot = Readonly<Record<StoredPurpose,
  PurposeState>>;

/** The answer in force for every kind, for one client. */
export function consentSnapshot(seed: readonly ConsentRecord[],
  added: readonly ConsentNote[], clientId: string): ConsentSnapshot {
  const out = {} as Record<StoredPurpose, PurposeState>;
  for (const st of consentFor(consentNotes(seed, added), clientId,
    STORED_PURPOSES)) out[st.purpose] = st;
  return out;
}

/** Same, from the whole book. */
export const snapshotOf = (book: BrokerBook,
  added: readonly ConsentNote[], clientId: string): ConsentSnapshot =>
  consentSnapshot(book.consents, added, clientId);

export const statusOf = (snap: ConsentSnapshot, p: StoredPurpose)
  : ConsentStatus => snap[p].status;
