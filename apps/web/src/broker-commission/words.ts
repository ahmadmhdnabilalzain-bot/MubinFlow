import type { Crumb } from "../ui/templates";

/** The words every page of the module carries (English; Arabic parked). */
export const MONTH_TEXT = "October 2026";

/** The one plain line that says the data is simulated. */
export const DEMO_LINE = "Demo: the insurers' statements are sample " +
  "data. Nothing is sent to an insurer and nothing is paid from here.";

export const HOME_CRUMB: Crumb = { label: "Commission from insurers",
  href: "#/broker-commissions/overview" };

export const href = (...rest: string[]): string =>
  `#/broker-commissions/${rest.map(encodeURIComponent).join("/")}`;
