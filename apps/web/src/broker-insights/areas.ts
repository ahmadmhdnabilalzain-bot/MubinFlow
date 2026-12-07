// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The broker's book and scores, under the Insights group of the
 * Reports bar word. The principal broker (General manager seat) and the
 * sales team manager open it; the IT seat does not (it shows premium
 * and commission). The back-office seats are opened by their grant.
 * Only a broker company has this module on (its `sectors`).
 */
export const AREAS: readonly Area[] = [
  { id: "broker-insights.book", section: "reports", group: "insights",
    label: { en: "Book and scores", ar: "المحفظة والتقييمات" },
    status: "live", archetype: "custom", roles: ["gm", "manager"],
    route: { section: "broker-insights" },
    blurb: "How is the book of business growing, which insurers pay " +
      "best for the effort, how many clients renew, and who needs a " +
      "call first?",
    keywords: "broker book of business premium growth insurer " +
      "profitability retention renewal cash flow lead score churn risk " +
      "cross-sell motor medical محفظة تقييم تجديد بيع متقاطع" },
];
