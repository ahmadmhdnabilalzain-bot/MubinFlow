import type { Area, AreaRoute } from "../nav/types";

/**
 * Navigation for the broker's documents and onboarding (session W4).
 * Both areas sit under the People panel and show for the broker sector
 * only (the module's `sectors`). The quoting seats see them: the
 * principal broker, the sales manager and the producer.
 *
 * The Arabic label is the English one: Arabic is parked for this
 * edition, so the Arabic locale falls back to English here.
 */
const SEATS = ["gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-docs", rest });

export const AREAS: readonly Area[] = [
  { id: "broker-docs.scan", section: "people", group: "papers",
    label: { en: "Scan a document", ar: "Scan a document" },
    status: "live", archetype: "custom", roles: SEATS, route: at("scan"),
    keywords: "scan document registration card vehicle emirates id " +
      "licence sample read confirm file broker" },
  { id: "broker-docs.onboarding", section: "people", group: "moves",
    label: { en: "New client onboarding", ar: "New client onboarding" },
    status: "live", archetype: "custom", roles: SEATS,
    route: at("onboarding"),
    keywords: "onboarding new client intake welcome pack documents " +
      "requested missing binding broker" },
];
