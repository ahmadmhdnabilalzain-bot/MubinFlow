import type { Role } from "../demo/state";
import type { Area } from "../nav/types";

/**
 * Fleets (broker edition, W8): the one page where a producer sees a
 * company's or a family's vehicles as one risk. Sales side of the bar,
 * next to the broker's other sales work. The principal broker, the sales
 * manager and the producers see it; IT, HR and the rest do not.
 */
export const FLEET_ROLES: readonly Role[] = ["gm", "manager", "employee"];

export const AREAS: readonly Area[] = [
  { id: "broker-fleets.list", section: "pay", group: "sales",
    label: { en: "Fleets", ar: "Fleets" },
    status: "live", archetype: "LF", roles: FLEET_ROLES,
    route: { section: "broker-fleets" },
    keywords: "fleet vehicles company family household multi car " +
      "discount renewal broker motor" },
];
