// Arabic is parked by the owner (broker edition): the `ar` label is the
// English text until a native review writes it.
import type { Area, AreaRoute } from "../nav/types";

/**
 * Insurer accounts: the principal broker (gm) and the back office
 * (finance officer and accountant, granted in nav/seats.ts) open them.
 */
const GM = ["gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-insurers", rest });
const label = (en: string) => ({ en, ar: en });

export const AREAS: readonly Area[] = [
  { id: "broker-insurers.overview", section: "pay", group: "changes",
    label: label("Insurer accounts"), status: "live", archetype: "RP",
    roles: GM, route: at("overview"),
    keywords: "insurer account premium remittance collected commission " +
      "kept net due remitted statement of account" },
  { id: "broker-insurers.prepare", section: "pay", group: "changes",
    label: label("Prepare a remittance"), status: "live",
    archetype: "FA", roles: GM, route: at("prepare"),
    keywords: "remittance pay insurer premium bank payment file release" },
];
