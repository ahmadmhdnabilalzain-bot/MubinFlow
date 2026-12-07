import { BROKER_TODAY, type BrokerBook, type BrokerClient, type Claim,
  type Policy } from "./source";
import { diffDays, IN_FORCE } from "./source";
import { EN as W } from "./words";

/**
 * The values a template is filled from, read from one client's record:
 * the contact, their live policy, their latest claim and the handler.
 * Pure: the broker's name is passed in (the tenant's, read by the
 * screen). Nothing here states a price, a date the broker did not
 * record, or an outcome.
 */
const LINE_WORD = (p: Policy | undefined): string =>
  p === undefined ? "" : p.kind.startsWith("motor") ? "motor"
    : "medical";

const STATUS_WORD = (s: string): string => s.replace(/_/g, " ");

export const contactName = (c: BrokerClient): string =>
  c.kind === "company" && c.contactPerson !== undefined
    ? c.contactPerson.name : c.name;

export function liveOf(book: BrokerBook, clientId: string)
  : Policy | undefined {
  const mine = book.policies.filter((p) => p.clientId === clientId);
  // A live policy first; one live and due for renewal is still cover.
  return mine.find((p) => p.status === "live")
    ?? mine.find((p) => IN_FORCE.includes(p.status));
}

export function latestClaimOf(book: BrokerBook, clientId: string)
  : Claim | undefined {
  return book.claims.filter((k) => k.clientId === clientId)
    .sort((a, b) => (a.filedOn < b.filedOn ? 1 : -1))[0];
}

export function templateVars(book: BrokerBook, c: BrokerClient): Record<
  string, string> {
  const live = liveOf(book, c.id);
  const claim = latestClaimOf(book, c.id);
  return {
    client: contactName(c),
    line: LINE_WORD(live),
    policyNo: live?.policyNo ?? "",
    endDate: live?.end ?? "",
    daysLeft: live === undefined ? ""
      : String(diffDays(BROKER_TODAY, live.end)),
    handler: W.handlerLine,
    documents: c.kind === "company" ? W.docsCompany : W.docsPerson,
    claimNo: claim?.claimNo ?? "",
    status: claim === undefined ? "" : STATUS_WORD(claim.status),
  };
}

/**
 * The values of a renewal reminder, built from the DUE policy (not the
 * client's first live one): its number, its line and its end date as
 * words ("26 December 2026", through `fmt`, the app's date formatter).
 */
export function reminderVars(book: BrokerBook, c: BrokerClient,
  due: Policy, fmt: (iso: string) => string): Record<string, string> {
  return { ...templateVars(book, c), line: LINE_WORD(due),
    policyNo: due.policyNo, endDate: fmt(due.end),
    daysLeft: String(Math.max(0, diffDays(BROKER_TODAY, due.end))) };
}
