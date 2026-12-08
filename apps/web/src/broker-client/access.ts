import type { AreaRoute } from "../nav/types";
import { clientOwns, type ClientRecordKind, type ClientScope }
  from "./scope";

/**
 * THE CLIENT SEAT'S ACCESS RULES (W15a): the one place that says what a
 * signed-in client may open. Deny by default, like the support seat
 * (nav/support-route-guard.ts): a client opens a path only when it is
 * on the client route map below, and a record named in the path is in
 * the client's own household. Every other route (every broker, HR, pay,
 * back-office, setup, report and item page) is refused by the same
 * guard that refuses a staff seat its pages (nav/registry.ts), and the
 * shell shows a client no staff navigation at all.
 *
 * Pure: reads only its arguments (tests need no screen, no clock).
 */

/** The route sections a client opens. */
export const CLIENT_SECTION = "client";
/** The invite page opens outside the shell (the link is the access). */
export const CLIENT_INVITE_SECTION = "client-invite";

/** The seven client buttons, in order. `rest` is the route after
 * `#/client`; the label key is in broker-client/words.ts. */
export const CLIENT_BUTTONS = [
  { id: "home", rest: [] },
  { id: "cover", rest: ["cover"] },
  { id: "claims", rest: ["claims"] },
  { id: "payments", rest: ["payments"] },
  { id: "documents", rest: ["documents"] },
  { id: "messages", rest: ["messages"] },
  { id: "profile", rest: ["profile"] },
] as const;
export type ClientButtonId = (typeof CLIENT_BUTTONS)[number]["id"];

/** Pages with no button of their own: Home opens them (the quotation
 * the handler shared). They are on the route map like the buttons. */
export const CLIENT_OFF_NAV = [
  { id: "quotes", rest: ["quotes"] },
  { id: "members", rest: ["members"] },
  { id: "fleet", rest: ["fleet"] },
  { id: "request", rest: ["request"] },
  { id: "getquote", rest: ["get-quote"] },
  { id: "property", rest: ["property"] },
] as const;
export type ClientPageId = ClientButtonId |
  (typeof CLIENT_OFF_NAV)[number]["id"];

/** Where each page may go deeper; the kind of record its id names. */
const RECORD_KIND: Readonly<Record<string, ClientRecordKind>> = {
  pol: "policy", clm: "claim", inv: "invoice", doc: "document",
  veh: "vehicle",
};

/**
 * Deeper words a page may add after a record (or its own root), for
 * example `#/client/cover/pol-001/card`. Any other word is refused, so
 * a new page must be listed here first.
 */
const WORDS: Readonly<Record<string, readonly string[]>> = {
  cover: ["card", "network", "terms", "benefits"],
  claims: ["new", "motor", "medical", "status"],
  payments: ["pay", "instalments", "receipt"],
  documents: ["download"],
  messages: [],
  profile: [],
  quotes: [],
  members: ["request", "card", "network"],
  fleet: ["request", "certificate"],
  request: ["fleet", "group-medical", "property"],
  "get-quote": [],
  property: [],
};

/** Roots only a company contact opens (the corporate side). */
export const COMPANY_ONLY: readonly string[] = ["members", "fleet",
  "property",
  "request"];

/** The buttons of a company contact's app, in order. Overview is
 * home; claims, payments, documents and messages are the shared pages. */
export const COMPANY_BUTTONS = [
  { id: "home", rest: [] },
  { id: "members", rest: ["members"] },
  { id: "fleet", rest: ["fleet"] },
  { id: "property", rest: ["property"] },
  { id: "claims", rest: ["claims"] },
  { id: "payments", rest: ["payments"] },
  { id: "documents", rest: ["documents"] },
  { id: "messages", rest: ["messages"] },
] as const;
export type CompanyButtonId = (typeof COMPANY_BUTTONS)[number]["id"];

/** A segment that looks like a record id ("pol-003", "inv-0012"). */
const RECORD_ID = /^[a-z]{2,4}-[a-z0-9-]+$/;
/** A quotation id: the data set's ("qt-012") or the desk's ("bq-0003"). */
const QUOTE_ID = /^(qt|bq)-\d{3,4}$/;
const MAX_DEPTH = 4;

/** The viewer a client seat signs in as (nav/seats.ts `Seat.client`). */
export interface ClientViewer {
  scope: ClientScope;
  /** True only when the company's sector is the broker's. */
  broker: boolean;
}

export type ClientDecision =
  | { allowed: true }
  | { allowed: false; reason: "NOT_BROKER" | "ROUTE_NOT_OPEN" |
    "NOT_YOURS" | "UNKNOWN_WORD" | "TOO_DEEP" };

/** May the client open this path, and if not, why. */
export function clientPathDecision(v: ClientViewer, path: AreaRoute)
  : ClientDecision {
  if (!v.broker) return { allowed: false, reason: "NOT_BROKER" };
  if (path.section !== CLIENT_SECTION) {
    return { allowed: false, reason: "ROUTE_NOT_OPEN" };
  }
  const rest = path.rest ?? [];
  if (rest.length === 0) return { allowed: true };
  const [root, ...deeper] = rest;
  const words = root === undefined ? undefined :
    Object.hasOwn(WORDS, root) ? WORDS[root] : undefined;
  if (words === undefined || (root !== undefined &&
    COMPANY_ONLY.includes(root) && !v.scope.isCompany) ||
    (root === "profile" && v.scope.isCompany)) {
    return { allowed: false, reason: "ROUTE_NOT_OPEN" };
  }
  if (deeper.length > MAX_DEPTH) {
    return { allowed: false, reason: "TOO_DEEP" };
  }
  for (const seg of deeper) {
    if (root === "quotes" && QUOTE_ID.test(seg)) {
      // The store, not the book, says whose a quotation is: the page
      // shows only the client's own (broker-portal/quotes.ts) and
      // answers "not found" for any other id.
      continue;
    }
    if (RECORD_ID.test(seg)) {
      const kind = Object.hasOwn(RECORD_KIND, seg.split("-")[0] ?? "") ?
        RECORD_KIND[seg.split("-")[0] ?? ""] : undefined;
      // A record of a kind the client never opens (a commission, a
      // statement, a quotation) is not theirs, whoever's it is.
      if (kind === undefined || !clientOwns(v.scope, kind, seg)) {
        return { allowed: false, reason: "NOT_YOURS" };
      }
    } else if (!words.includes(seg)) {
      return { allowed: false, reason: "UNKNOWN_WORD" };
    }
  }
  return { allowed: true };
}

/** True when the client viewer may open the path (the shell's guard). */
export const clientPathOpen = (v: ClientViewer, path: AreaRoute): boolean =>
  clientPathDecision(v, path).allowed;

/** The stored word of a client sign-in: "client:<household head id>",
 * or for a company contact "client:<company id>~<contact id>". */
export const CLIENT_WORD = "client:";

const WORD = /^cli-\d{3}(~ctc-\d{3}-[a-z]+)?$/;

/** The client id in a stored sign-in word, or null when it is not one. */
export function clientIdOf(word: string | null): string | null {
  if (word === null || !word.startsWith(CLIENT_WORD)) return null;
  const id = word.slice(CLIENT_WORD.length);
  return WORD.test(id) ? id.split("~")[0] ?? null : null;
}

/** The company contact in a stored sign-in word, or null. */
export function contactIdOf(word: string | null): string | null {
  if (word === null || !word.startsWith(CLIENT_WORD)) return null;
  const id = word.slice(CLIENT_WORD.length);
  return WORD.test(id) ? id.split("~")[1] ?? null : null;
}

/** The stored word for a client seat (a contact adds theirs). */
export const clientWord = (clientId: string, contactId: string | null)
  : string => CLIENT_WORD + clientId +
    (contactId === null ? "" : `~${contactId}`);
