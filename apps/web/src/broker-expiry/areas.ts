// Arabic is parked by the owner (broker edition): the `ar` label is the
// English text until a native review writes it.
import type { Area } from "../nav/types";

/**
 * Documents expiring: the principal broker, the sales manager and the
 * producers and account handlers open it; the back office and IT do not.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-expiry.list", section: "people", group: "team",
    label: { en: "Client documents expiring",
      ar: "Client documents expiring" },
    status: "live", archetype: "LF",
    roles: ["gm", "manager", "employee"],
    route: { section: "broker-expiry", rest: ["list"] },
    keywords: "documents expiring expired emirates id visa vehicle " +
      "registration licence reminder task renew" },
];
