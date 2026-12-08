import type { Role } from "../demo/state";
import type { Area } from "../nav/types";

/**
 * Company property (broker edition, PL2): quotations, bind and issue,
 * policies, endorsements and claims for offices, shops, warehouses and
 * factories. Under People, in the team group, beside Quotations. The
 * principal broker, the sales team manager and the producers see it.
 */
export const PROPERTY_ROLES: readonly Role[] = ["gm", "manager",
  "employee"];

export const AREAS: readonly Area[] = [
  { id: "broker-property.list", section: "people", group: "team",
    label: { en: "Property", ar: "Property" }, status: "live",
    archetype: "LF", roles: PROPERTY_ROLES,
    route: { section: "broker-property" },
    keywords: "property commercial office shop warehouse factory " +
      "fire all risks machinery breakdown business interruption " +
      "survey quotation broker company" },
];
