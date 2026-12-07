/* Rules banner shown to client and broker once a policy is linked. */
import { formatAed } from "@payroll/engine";
import { FAULT_LABELS, faultRow, type FaultLabelRow } from "./faultLabels";
import type { FaultLabel, MotorPolicyTerms, RepairType } from "./types";

export type ExcessApplies = "yes" | "no" | "to-confirm";

export interface PolicyBanner {
  readonly repair: { type: RepairType; reason: string };
  readonly excess: {
    amount: bigint;
    applies: ExcessApplies;
    reason: string;
  };
  readonly addOns: {
    replacementCar: { covered: boolean; reason: string };
    roadsideHelp: { covered: boolean; reason: string };
  };
}

const REPAIR_REASON: Record<RepairType, string> = {
  agency: "Your policy repairs the car at the brand's own agency.",
  "network-garage":
    "Your policy repairs the car at the insurer's network garage.",
};

function atFaultOf(
  fault: FaultLabel | null,
  table: readonly FaultLabelRow[],
): "yes" | "no" | "unknown" {
  if (fault === null) return "unknown";
  return faultRow(fault, table)?.atFault ?? "unknown";
}

export function excessApplies(
  terms: MotorPolicyTerms,
  fault: FaultLabel | null,
  table: readonly FaultLabelRow[] = FAULT_LABELS,
): ExcessApplies {
  if (terms.excessAppliesWhenNotAtFault) return "yes";
  const at = atFaultOf(fault, table);
  if (at === "yes") return "yes";
  if (at === "no") return "no";
  return "to-confirm";
}

const EXCESS_REASON: Record<ExcessApplies, (a: string) => string> = {
  yes: (a) => `You pay the excess of ${a} on this claim.`,
  no: (a) => `The excess of ${a} does not apply when you are not at fault.`,
  "to-confirm": (a) =>
    `The excess of ${a} applies only if you are at fault. `
    + "Fault is still to be confirmed.",
};

export function policyBanner(
  terms: MotorPolicyTerms,
  fault: FaultLabel | null,
  table: readonly FaultLabelRow[] = FAULT_LABELS,
): PolicyBanner {
  const applies = excessApplies(terms, fault, table);
  const amount = formatAed(terms.excess);
  return {
    repair: {
      type: terms.repairType,
      reason: REPAIR_REASON[terms.repairType],
    },
    excess: {
      amount: terms.excess,
      applies,
      reason: EXCESS_REASON[applies](amount),
    },
    addOns: {
      replacementCar: terms.replacementCar
        ? { covered: true, reason: "A replacement car is covered." }
        : { covered: false, reason: "A replacement car is not covered." },
      roadsideHelp: terms.roadsideHelp
        ? { covered: true, reason: "Roadside help is covered." }
        : { covered: false, reason: "Roadside help is not covered." },
    },
  };
}
