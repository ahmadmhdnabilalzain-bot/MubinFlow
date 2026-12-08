import { useOptionalDemo } from "../demo/state";
import type { PayComAdded } from "./state";

/**
 * The commission HR has added to the October run, or null (and always
 * null for the bank). Readers that build their figures from the
 * package (the reports, the board pack, the run list) lay it on with
 * the pure overlays in this module, so every page reads the one run.
 */
export function useCommissionAdded(): PayComAdded | null {
  return useOptionalDemo()?.state.brokerPayCom?.added ?? null;
}
