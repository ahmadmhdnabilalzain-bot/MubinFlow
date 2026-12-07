import type { Area, AreaRoute } from "../nav/types";

/**
 * Quotes not finished (broker module `broker-funnel`): the visitors
 * who began an online quote and have not paid. The sales seats work
 * it; HR and the IT seat do not.
 */
const SALES = ["gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker", rest: ["online-quotes", ...rest] });

export const AREAS: readonly Area[] = [
  { id: "broker-funnel.unfinished", section: "people", group: "team",
    label: { en: "Online quotes", ar: "Online quotes" },
    status: "live", archetype: "LF", roles: SALES, route: at(),
    keywords: "online quote not finished follow up prospect link " +
      "campaign motor paid" },
];
