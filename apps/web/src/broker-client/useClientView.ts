import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { claimsWithSteps } from "../broker-medical-claims/state";
import { clientView, type ClientView } from "./scope";
import { brokerBook } from "./viewer";

/** The signed-in client's own records, or null for anyone else. The
 * only way a client page reads the broker's book (scope.ts). */
export function useClientView(): ClientView | null {
  const { state } = useDemo();
  const id = state.clientId;
  const steps = state.brokerMedical;
  /* Medical claims are read through the steps staff recorded, so the
   * client sees the same state as the staff (one source). */
  return useMemo(() => {
    if (id === null) return null;
    const book = brokerBook();
    return clientView({ ...book, claims: claimsWithSteps(book.claims,
      { brokerMedical: steps }) }, id);
  }, [id, steps]);
}
