// Arabic is parked by the owner: the labels repeat the English words,
// the project's fallback, until native Arabic is supplied.
import type { Area, AreaRoute } from "../nav/types";

/**
 * Quotations (broker module `broker-quotes`), in the Team group of the
 * people section: the list and the builder. The principal broker, the sales
 * team manager and producers and handlers (employee seat) use them;
 * HR and the IT seat do not (they hold no client quotations).
 */
const SALES = ["gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker", rest: ["quotes", ...rest] });
const both = (s: string): { en: string; ar: string } =>
  ({ en: s, ar: s });

export const AREAS: readonly Area[] = [
  { id: "broker-quotes.list", section: "people", group: "team",
    label: both("Quotations"), status: "live", archetype: "LF",
    roles: SALES, route: at(),
    keywords: "quotation quote quotes broker motor medical insurer " +
      "comparison panel premium renewal template" },
  { id: "broker-quotes.new", section: "people", group: "team",
    label: both("New quotation"), status: "live", archetype: "FA",
    roles: SALES, route: at("new"),
    keywords: "new quotation quote builder risk vehicle family " +
      "census add-ons broker fee" },
];
