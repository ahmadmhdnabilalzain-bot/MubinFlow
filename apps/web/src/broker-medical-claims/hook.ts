import { useMemo } from "react";
import { storyMedicalClaims } from "../broker-claimdesk/story";
import { useBook } from "../broker-book/hook";
import { useDemo } from "../demo/state";
import { buildBrokerBook } from "./source";
import { medicalClaimRows, type MedicalClaimRow } from "./source";

/**
 * The medical claim rows for the screens: the broker data set (fixed and
 * deterministic), the medical claims a client sent from the app
 * (broker-portal story), all read through the steps recorded in the demo
 * store, so a step taken on the claim page shows on the list at once. It
 * reads no clock.
 */
export function useMedicalRows(): MedicalClaimRow[] {
  const { state } = useDemo();
  const mine = state.brokerPortalClaims;
  const steps = state.brokerMedical;
  const { scoped } = useBook();
  return useMemo(() => {
    const book = buildBrokerBook();
    const claims = [...book.claims, ...storyMedicalClaims(book, mine)];
    return medicalClaimRows(scoped({ ...book, claims }), [], steps);
  }, [mine, steps, scoped]);
}
