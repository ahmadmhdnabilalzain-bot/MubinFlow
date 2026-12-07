import { fils, type Fils } from "@payroll/engine";
import type { StaffSlot } from "./types";

/**
 * Sales targets for the broker's producers and account handlers
 * (BK2). FICTIONAL, sample figures for the demo: whole fils, one row
 * per staff slot. A month figure is for October 2026; the year figure
 * is for the ten months January to October. They are the broker's own
 * aims, kept here beside the rest of the broker content; nothing reads
 * them but the performance page.
 */
export interface SlotTarget {
  slot: StaffSlot;
  /** Net premium written in the month. */
  monthPremium: Fils;
  /** Net premium written from January to the month end. */
  ytdPremium: Fils;
  /** New policies sold in the month. */
  monthPolicies: number;
}

const aed = (n: number): Fils => fils(BigInt(n) * 100n);

export const SLOT_TARGETS: readonly SlotTarget[] = [
  { slot: "PR-01", monthPremium: aed(70_000), ytdPremium: aed(300_000),
    monthPolicies: 8 },
  { slot: "PR-02", monthPremium: aed(48_000), ytdPremium: aed(350_000),
    monthPolicies: 6 },
  { slot: "PR-03", monthPremium: aed(50_000), ytdPremium: aed(450_000),
    monthPolicies: 5 },
  { slot: "AH-01", monthPremium: aed(75_000), ytdPremium: aed(600_000),
    monthPolicies: 10 },
  { slot: "AH-02", monthPremium: aed(70_000), ytdPremium: aed(480_000),
    monthPolicies: 9 },
];
