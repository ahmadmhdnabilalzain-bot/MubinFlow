import type { Area } from "../nav/types";
import { RENEWALS_SECTION } from "./routes";

/**
 * The renewals page in the navigation. Roles: the principal broker (gm),
 * the sales manager (manager) and producers (employee); back office and
 * IT do not see it. `module` hides the link while the broker module is
 * off for the company. The label has no Arabic yet (parked by the owner):
 * the English text stands in for it.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-renewals.list", section: "pay", group: "sales",
    label: { en: "Renewals", ar: "Renewals" },
    status: "live", archetype: "LF",
    roles: ["gm", "manager", "employee"],
    route: { section: RENEWALS_SECTION },
    module: "broker-renewals",
    keywords: "renewal renew reminder lapse lapsed policy expiry 45 30 " +
      "15 days registration broker motor medical" },
];
