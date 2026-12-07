import { useMemo } from "react";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { medicalClaimRows, type MedicalClaimRow } from "./source";

/**
 * The medical claim rows for the screens, built once per mount from the
 * broker data set. The data set is fixed and deterministic, so nothing
 * here reads the clock or any state.
 */
export function useMedicalRows(): MedicalClaimRow[] {
  return useMemo(() => medicalClaimRows(buildBrokerBook()), []);
}
