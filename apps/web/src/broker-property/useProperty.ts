import { useMemo } from "react";
import { brokerBook } from "../broker-client/viewer";
import { useBook } from "../broker-book/hook";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { Role } from "../demo/state";
import type { GmStep } from "../broker-group-medical/state";

/** The state, the demo's day and the stamp every staff step carries. */
export function useProperty() {
  const { data, state, dispatch } = useDemo();
  const book = useBook();
  const today = useMemo(() => brokerBook().today, []);
  const by = personFor(data, state.role);
  const stamp = (status: GmStep["status"]): GmStep => ({ by,
    role: state.role as Role, on: today, status });
  /** Is this client, or this request's lead, in the seat's book? */
  const inBook = (clientId: string | null, leadId: string | null)
    : boolean => {
    if (book.book.all) return true;
    if (clientId !== null && book.book.client(clientId)) return true;
    const lead = leadId === null ? undefined
      : state.crm?.leads.find((l) => l.id === leadId);
    return lead !== undefined && book.book.owns(lead.owner);
  };
  return { state, dispatch, p: state.bkProperty, today, by, stamp,
    role: state.role as Role, me: book.me, readOnly: state.readOnly,
    inBook, nameOf: book.nameOf };
}
