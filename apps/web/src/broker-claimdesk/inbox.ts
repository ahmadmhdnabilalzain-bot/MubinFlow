/* The shared claims@ inbox (SIMULATED). The replies are the data set's
   (F0b `insurerMessages`); each is matched to its claim by the reference
   it quotes with the motor claims logic's matchReply, and what cannot be
   matched waits in a "to file" list for a person. A reply may quote the
   insurer's own reference (motor) or our claim number. */
import type { BrokerBook, Claim } from "./source";
import { instantMs } from "./clock";
import { matchReply, type InboxMessage } from "../motorclaims";

export interface InboxItem {
  id: string;
  /** Sender address (the insurer's claims desk). */
  from: string;
  fromName: string;
  insurerId: string;
  subject: string;
  body: string;
  /** "YYYY-MM-DDTHH:MM". */
  receivedAt: string;
}

/** The replies, newest first, with the sender's desk named. */
export function inboxItems(book: BrokerBook): InboxItem[] {
  return book.insurerMessages.map((m) => {
    const ins = book.insurers.find((i) => i.id === m.insurerId)!;
    return { id: m.id, from: ins.claimsContact.email,
      fromName: ins.claimsContact.name, insurerId: m.insurerId,
      subject: m.subject, body: m.body, receivedAt: m.at };
  }).sort((a, b) => instantMs(b.receivedAt) - instantMs(a.receivedAt)
    || a.id.localeCompare(b.id));
}

/** The references a reply to this claim may quote. */
export const refsOf = (c: Claim): string[] => [c.claimNo,
  ...(c.motor?.insurerReference === undefined ? []
    : [c.motor.insurerReference])];

export interface MatchedItem {
  item: InboxItem;
  claimId: string;
  /** By reference, or filed by hand. */
  how: "reference" | "filed";
}

export interface InboxView {
  matched: MatchedItem[];
  toFile: InboxItem[];
}

/** Matches every message to its claim; `filed` holds hand-filed ones. */
export function inboxView(items: readonly InboxItem[],
  claims: readonly Claim[], filed: Readonly<Record<string, string>>)
  : InboxView {
  const owner = new Map<string, string>();
  for (const c of claims) for (const r of refsOf(c)) owner.set(r, c.id);
  const refs = [...owner.keys()];
  const matched: MatchedItem[] = [];
  const toFile: InboxItem[] = [];
  for (const item of items) {
    const hand = filed[item.id];
    if (hand !== undefined) {
      matched.push({ item, claimId: hand, how: "filed" });
      continue;
    }
    const msg: InboxMessage = { from: item.from, subject: item.subject,
      body: item.body, receivedAt: instantMs(item.receivedAt) };
    const r = matchReply(msg, refs);
    const claimId = r.matched ? owner.get(r.ref) : undefined;
    if (claimId === undefined) toFile.push(item);
    else matched.push({ item, claimId, how: "reference" });
  }
  return { matched, toFile };
}
