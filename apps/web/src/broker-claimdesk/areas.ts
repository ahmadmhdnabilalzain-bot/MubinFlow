import type { Area, AreaRoute } from "../nav/types";
import { EN } from "./words";

/**
 * Where the claims desk shows in the navigation: Checks and cases, for
 * the principal broker, sales managers, producers and account handlers.
 * (Arabic is parked: the Arabic label repeats the English one.)
 */
const ROLES = ["gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-claimdesk", rest });

export const AREAS: readonly Area[] = [
  { id: "broker-claimdesk.board", section: "people", group: "checks",
    label: { en: EN["nav.board"], ar: EN["nav.board"] },
    status: "live", archetype: "LF", roles: ROLES, route: at("board"),
    keywords: "claims desk motor medical insurer follow-up timer " +
      "notification dispatch red call reimbursement pre-authorisation" },
  { id: "broker-claimdesk.inbox", section: "people", group: "checks",
    label: { en: EN["nav.inbox"], ar: EN["nav.inbox"] },
    status: "live", archetype: "LF", roles: ROLES, route: at("inbox"),
    keywords: "claims inbox reply insurer reference to file match " +
      "claims desk" },
  { id: "broker-claimdesk.settings", section: "people", group: "checks",
    label: { en: EN["nav.settings"], ar: EN["nav.settings"] },
    status: "live", archetype: "ST", roles: ["gm", "manager"],
    route: at("settings"),
    keywords: "follow-up targets hours insurer claim register " +
      "repair order decision settings" },
];
