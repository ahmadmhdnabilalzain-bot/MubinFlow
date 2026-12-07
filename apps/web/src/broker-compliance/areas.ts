import type { Area } from "../nav/types";
import { PAGE_ROLES } from "./model";
import { PAGE_TITLE } from "./words";

/**
 * The page's one navigation entry (Setup, Access and sign-off). It
 * opens `#/broker/compliance`; the tab is the second part of the route.
 * Seen by the principal broker and the sales team manager only.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-compliance.audit", section: "setup", group: "access",
    label: { en: PAGE_TITLE, ar: PAGE_TITLE }, status: "live",
    archetype: "custom", roles: PAGE_ROLES,
    route: { section: "broker", rest: ["compliance"] },
    keywords: "audit trail consent marketing call recording data sharing " +
      "documents expiry sign-in second step broker log activity",
    module: "broker-compliance" },
];
