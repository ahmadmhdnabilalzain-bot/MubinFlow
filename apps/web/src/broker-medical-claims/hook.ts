import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { buildBrokerBook } from "./source";
import { medicalClaimRows, type MedicalClaimRow } from "./source";

/**
 * The medical claim rows for the screens: the broker data set (fixed and
 * deterministic) read through the steps recorded in the demo store, so a
 * step taken on the claim page shows on the list at once. It reads no
 * clock.
 */
export function useMedicalRows(): MedicalClaimRow[] {
  const { state } = useDemo();
  const steps = state.brokerMedical;
  return useMemo(() => medicalClaimRows(buildBrokerBook(), steps),
    [steps]);
}
