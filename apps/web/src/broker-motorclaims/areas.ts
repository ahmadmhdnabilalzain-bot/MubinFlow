import type { Area, AreaRoute } from "../nav/types";

/**
 * Motor claims for the broker (module `broker-motorclaims`): the claims
 * list and each claim's page, and the intake form. The producer, the
 * sales team manager and the principal broker use them; no other seat
 * does (a client opens the intake through its own link, W15).
 */
const SEATS = ["gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-motorclaims", rest });

export const AREAS: readonly Area[] = [
  { id: "broker-motorclaims.list", section: "people", group: "team",
    label: { en: "Motor claims", ar: "Motor claims" }, status: "live",
    archetype: "LF", roles: SEATS, route: at("claims"),
    module: "broker-motorclaims",
    keywords: "motor claim accident garage repair police report photos " +
      "excess surveyor repair order recovery truck broker" },
  { id: "broker-motorclaims.intake", section: "people", group: "team",
    label: { en: "New motor claim", ar: "New motor claim" },
    status: "live", archetype: "FA", roles: SEATS, route: at("intake"),
    module: "broker-motorclaims",
    keywords: "new motor claim intake accident report photos policy " +
      "rules banner whatsapp link" },
];
