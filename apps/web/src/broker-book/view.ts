import { brokerBook } from "../broker-clients/source";
import { isBrokerCompany } from "../broker-client/viewer";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { meOf } from "../signoff/helpers";
import { bookOf, type Book, type Staffing } from "./rule";
import { staffingOf } from "./state";

/** The data set's own producer and handler of a client. */
export const baseOf = (id: string) => {
  const c = brokerBook().clients.find((x) => x.id === id);
  return c === undefined ? null
    : { producer: c.producer, handler: c.handler };
};

/** The seat's book and the assignments in force, from the state alone
 * (no screen needed): what Home figures, the To-do and the bell read. In
 * any company but the broker it is the whole company. */
export interface BookView { book: Book; staffing: Staffing; me: string }

export function viewOf(d: DemoData, s: Pick<DemoState, "role" | "seatGrants"
  | "brokerBook" | "clientId" | "meId">): BookView {
  const staffing = staffingOf(s.brokerBook, baseOf);
  const me = meOf(d, s as DemoState);
  const book = bookOf({ role: isBrokerCompany() ? s.role : "gm",
    grants: s.seatGrants, emp: me, client: s.clientId != null }, staffing);
  return { book, staffing, me };
}
