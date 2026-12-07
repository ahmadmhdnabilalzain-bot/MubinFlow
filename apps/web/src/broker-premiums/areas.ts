// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../nav/types";

/**
 * Broker premiums (module `broker-premiums`, broker sector only): the
 * premium invoices, the past-due list and cash flow by line of
 * business. The IT seat sees none of it (it shows money).
 */
const SEATS = ["gm", "hr", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "bkprem", rest });

export const AREAS: readonly Area[] = [
  { id: "bkprem.premiums", section: "reports", group: "finance",
    label: { en: "Premiums", ar: "الأقساط" },
    status: "live", archetype: "LF", roles: SEATS, route: at("premiums"),
    keywords: "premium invoice policy payment link instalment plan " +
      "receipt broker motor medical card wallet" },
  { id: "bkprem.pastdue", section: "reports", group: "finance",
    label: { en: "Past due premiums", ar: "الأقساط المتأخرة" },
    status: "live", archetype: "LF", roles: SEATS, route: at("past-due"),
    keywords: "past due overdue late premium client policy renewal " +
      "instalment missed broker" },
  { id: "bkprem.cash", section: "reports", group: "finance",
    label: { en: "Line cash flow", ar: "التدفق النقدي حسب الفرع" },
    status: "live", archetype: "RP", roles: SEATS, route: at("cash"),
    blurb: "How much premium did each line of business bill, collect " +
      "and give back as credit notes?",
    keywords: "cash flow line of business motor medical premium " +
      "collected credit note broker" },
];
