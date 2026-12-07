import { useMemo } from "react";
import { portalScope, type ClientScope } from "../broker-portal/scope";
import type { ClientView } from "../broker-client/scope";
import { useLiveBook } from "../broker-client/useClientView";
import { contactById, type CompanyContact } from "../broker-client/contacts";
import { useDemo } from "../demo/state";

/** The company's portal records, read through its own client view. */
export function useCompanyScope(v: ClientView): ClientScope | null {
  const book = useLiveBook();
  return useMemo(() => portalScope(v, book), [v, book]);
}

/** The contact who is signed in, or null. */
export function useContact(): CompanyContact | null {
  return contactById(useDemo().state.contactId);
}
