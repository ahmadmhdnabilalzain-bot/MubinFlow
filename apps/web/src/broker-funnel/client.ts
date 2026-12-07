import type { BrokerBook } from "../broker-quotes/source";
import type { AboutForm, Journey } from "./types";
import { mobileKey } from "./validate";

/**
 * Who the visitor is in the books (pure): a client already in the
 * book with the same mobile or the same email is that client; an
 * earlier online journey with the same mobile or email is that same
 * new client; anyone else is a new client with their own id. A new
 * client's id is made from the journey's number, so it is the same on
 * every reload and is never the same as a person already in the book.
 */
export const NEW_CLIENT_PREFIX = "fnc-";

const lower = (s: string): string => s.trim().toLowerCase();

export const clientIdOfJourney = (journeyId: string): string =>
  NEW_CLIENT_PREFIX + journeyId.replace(/^fj-/, "");

/** The id a visitor is, given the book and the earlier journeys. */
export function matchClient(book: Pick<BrokerBook, "clients">,
  journeys: readonly Journey[], about: AboutForm, journeyId: string):
  string {
  const key = mobileKey(about.mobile);
  const mail = lower(about.email);
  const same = (phone: string, email: string): boolean =>
    mobileKey(phone) === key || (mail !== "" && lower(email) === mail);
  const known = book.clients.find((c) => c.kind === "individual" &&
    same(c.phone, c.email));
  if (known !== undefined) return known.id;
  const earlier = journeys.find((j) => j.id !== journeyId &&
    j.clientId !== null && j.status === "paid" &&
    same(j.about.mobile, j.about.email));
  return earlier?.clientId ?? clientIdOfJourney(journeyId);
}
