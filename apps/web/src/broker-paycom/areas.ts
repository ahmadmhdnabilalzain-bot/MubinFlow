// Arabic is parked by the owner (broker edition): the `ar` label is the
// English text until a native review writes it.
import type { Area } from "../nav/types";

/**
 * Producer performance: the principal broker (General manager seat)
 * and the sales team manager read it. It sits with the book and scores
 * under Insights. Only a broker company has this module on.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-paycom.performance", section: "reports",
    group: "insights",
    label: { en: "Producer performance", ar: "Producer performance" },
    status: "live", archetype: "custom", roles: ["gm", "manager"],
    exceptGrants: ["branch_manager"],
    route: { section: "broker-performance" },
    blurb: "What each producer and account handler wrote, sold and " +
      "kept this month and this year, and the commission it earned, " +
      "against the target.",
    keywords: "broker producer performance target premium written " +
      "policies sold renewals kept commission earned paid handler" },
];
