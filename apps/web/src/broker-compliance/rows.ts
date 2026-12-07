import type { AuditAddition } from "../demo/audit-state";
import type { ClientDocument } from "./source";
import type { BrokerBook } from "./source";
import {
  type ActivityRow, type ConsentNote, nameIndex,
  newestFirst,
} from "./model";
import { capital, documentLine } from "./format";
import { CHANNEL_WORD, KIND_WORD, PURPOSE_WORD } from "./words";
import { consentNotes } from "./store";

/** How many activity lines the page lists (newest first). */
export const ACTIVITY_LIMIT = 200;

/** Every consent answer: the data set's, then the ones kept here. */
export function allNotes(book: BrokerBook,
  added: readonly ConsentNote[]): ConsentNote[] {
  return consentNotes(book.consents, added);
}

const consentLine = (n: ConsentNote): string =>
  capital(`${PURPOSE_WORD[n.purpose]} ${n.granted ? "given" : "withdrawn"}, ` +
    `taken by ${CHANNEL_WORD[n.channel]}`);

const docLine = (d: ClientDocument): string =>
  documentLine(KIND_WORD[d.kind] ?? d.kind, d.title);

/** The broker's activity: consent answers, documents on file, and the
 * audit lines this session wrote for broker records. */
export function activityRows(book: BrokerBook,
  added: readonly ConsentNote[],
  audits: readonly AuditAddition[]): ActivityRow[] {
  const rows: ActivityRow[] = [];
  for (const n of allNotes(book, added)) {
    rows.push({ id: `consent-${n.id}`, at: n.at, clientId: n.clientId,
      kind: "consent", what: consentLine(n), who: n.who });
  }
  for (const d of book.documents) {
    rows.push({ id: `doc-${d.id}`, at: d.uploadedOn,
      clientId: d.clientId, kind: "document", what: docLine(d),
      who: d.uploadedBy });
  }
  audits.forEach((a, i) => {
    if (!a.subject.kind.startsWith("broker-")) return;
    rows.push({ id: `audit-${i}`, at: a.on,
      clientId: a.subject.id, kind: "audit", what: capital(a.summary),
      who: a.actorId });
  });
  return newestFirst(rows).slice(0, ACTIVITY_LIMIT);
}

/** The client's name for a row, or a dash when it names no client. */
export const clientLabel = (book: BrokerBook, id: string | null): string =>
  id === null ? "-" : nameIndex(book.clients)[id] ?? "-";
