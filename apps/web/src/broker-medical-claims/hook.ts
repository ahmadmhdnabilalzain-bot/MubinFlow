import { useMemo } from "react";
import { storyMedicalClaims } from "../broker-claimdesk/story";
import { useDemo } from "../demo/state";
import { buildBrokerBook } from "./source";
import { medicalClaimRows, type MedicalClaimRow } from "./source";

/**
 * The medical claim rows for the screens, built once per mount from the
 * broker data set. The data set is fixed and deterministic, so nothing
 * here reads the clock. Medical claims a client sent from the app
 * (broker-portal story) are added after the data set's own.
 */
export function useMedicalRows(): MedicalClaimRow[] {
  const { state } = useDemo();
  const mine = state.brokerPortalClaims;
  return useMemo(() => {
    const book = buildBrokerBook();
    return medicalClaimRows(book, storyMedicalClaims(book, mine));
  }, [mine]);
}
