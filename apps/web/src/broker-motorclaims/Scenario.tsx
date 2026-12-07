import type { ComponentType } from "react";
import type { Loaded } from "./hooks";
import type { ClaimRoute } from "../motorclaims";

/**
 * Where the other two scenarios plug in (W13b): a folder `reimburse/`
 * with `index.tsx`, and a folder `total-loss/` with `index.tsx`, each
 * default-exporting a component that takes `{ loaded }`. They are found
 * by glob, so this file never imports a folder that may not exist yet.
 */
export interface ScenarioProps { loaded: Loaded }

const FILES = import.meta.glob<{ default: ComponentType<ScenarioProps> }>(
  ["./reimburse/index.tsx", "./total-loss/index.tsx"], { eager: true });

const FOLDER: Record<Exclude<ClaimRoute, "garage">, string> = {
  reimbursement: "./reimburse/index.tsx",
  "total-loss": "./total-loss/index.tsx",
};

export function scenarioFor(r: Exclude<ClaimRoute, "garage">)
  : ComponentType<ScenarioProps> | null {
  return FILES[FOLDER[r]]?.default ?? null;
}

export const SCENARIO_WORD: Record<ClaimRoute, string> = {
  garage: "Garage repair", reimbursement: "Cash reimbursement",
  "total-loss": "Total loss",
};
