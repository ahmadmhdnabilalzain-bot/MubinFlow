/* The shared claims@ inbox (SIMULATED). Each insurer reply is matched to
   its claim by reference (the motor claims logic's matchReply); what
   cannot be matched waits in a "to file" list for a person. The messages
   are built from the data set, so they are the same on every visit. */
import type { BrokerBook, Claim } from "@payroll/demo-data/broker/types";
import { instantMs } from "./clock";
import { matchReply, type InboxMessage } from "../motorclaims";
import { isOpen } from "./stage";

export interface InboxItem {
  id: string;
  /** Sender address. */
  from: string;
  fromName: string;
  subject: string;
  body: string;
  /** "YYYY-MM-DDTHH:MM". */
  receivedAt: string;
}

const addHour = (iso: string): string => {
  const h = Number(iso.slice(11, 13)) + 1;
  return h > 23 ? iso : `${iso.slice(0, 11)}${String(h).padStart(2, "0")}${
    iso.slice(13)}`;
};

/** What each status reads like in an insurer's reply. */
const LINE: Partial<Record<Claim["status"], readonly [string, string]>> = {
  in_review: ["registered", "We have registered the claim and it is with "
    + "our assessor."],
  accepted: ["accepted", "The claim is accepted; settlement follows."],
  info_requested: ["more information needed", "Please send the doctor's "
    + "report so that we can answer the request."],
};

/**
 * The seeded replies: one for each open claim the insurer has moved,
 * written to the claim's reference (in the subject, and for every third
 * one only in the body), and four that a person has to file: no
 * reference, two references, a reference of a claim already closed,
 * and a general notice.
 */
export function seededInbox(book: BrokerBook): InboxItem[] {
  const out: InboxItem[] = [];
  const claims = [...book.claims].sort((a, b) =>
    a.claimNo.localeCompare(b.claimNo));
  for (const c of claims) {
    const line = LINE[c.status];
    const last = c.history[c.history.length - 1];
    if (line === undefined || last === undefined || !isOpen(c)) continue;
    const ins = book.insurers.find((i) => i.id === c.insurerId)!;
    const tpa = c.tpaId === undefined ? undefined
      : book.tpas.find((t) => t.id === c.tpaId);
    const who = tpa === undefined ? ins.claimsContact : tpa.contact;
    const inBody = out.length % 3 === 2;
    out.push({ id: `in-${c.id}`, from: who.email, fromName: who.name,
      subject: inBody ? `Claim update: ${line[0]}`
        : `${c.claimNo}: ${line[0]}`,
      body: inBody ? `Re ${c.claimNo}. ${line[1]}` : line[1],
      receivedAt: addHour(last.at) });
  }
  const open = claims.filter(isOpen);
  const closed = claims.find((c) => !isOpen(c));
  const day = `${book.today}T`;
  const a = open[0];
  const b = open[1];
  const sender = (id: string): { email: string; name: string } => {
    const i = book.insurers.find((x) => x.id === id) ?? book.insurers[0]!;
    return { email: i.claimsContact.email, name: i.claimsContact.name };
  };
  const s0 = sender(a?.insurerId ?? "");
  out.push({ id: "in-extra-1", from: s0.email, fromName: s0.name,
    subject: "Update on the claim you sent",
    body: "We need a few more days on this one. No reference was given.",
    receivedAt: `${day}09:12` });
  if (a !== undefined && b !== undefined) {
    out.push({ id: "in-extra-2", from: s0.email, fromName: s0.name,
      subject: `Two claims: ${a.claimNo} and ${b.claimNo}`,
      body: "Both are in review. Please confirm which one comes first.",
      receivedAt: `${day}10:40` });
  }
  if (closed !== undefined) {
    out.push({ id: "in-extra-3", from: s0.email, fromName: s0.name,
      subject: `${closed.claimNo}: payment note`,
      body: "A remittance advice for a claim we already closed.",
      receivedAt: `${day}11:05` });
  }
  out.push({ id: "in-extra-4", from: s0.email, fromName: s0.name,
    subject: "Claims desk hours over the holiday",
    body: "A general notice for all brokers. No claim is named.",
    receivedAt: `${day}08:30` });
  return out.sort((x, y) => instantMs(y.receivedAt)
    - instantMs(x.receivedAt) || x.id.localeCompare(y.id));
}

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
  const open = claims.filter(isOpen);
  const refs = open.map((c) => c.claimNo);
  const matched: MatchedItem[] = [];
  const toFile: InboxItem[] = [];
  for (const item of items) {
    const msg: InboxMessage = { from: item.from, subject: item.subject,
      body: item.body, receivedAt: instantMs(item.receivedAt) };
    const hand = filed[item.id];
    if (hand !== undefined) {
      matched.push({ item, claimId: hand, how: "filed" });
      continue;
    }
    const r = matchReply(msg, refs);
    const claim = r.matched ? open.find((c) => c.claimNo === r.ref)
      : undefined;
    if (claim === undefined) toFile.push(item);
    else matched.push({ item, claimId: claim.id, how: "reference" });
  }
  return { matched, toFile };
}
