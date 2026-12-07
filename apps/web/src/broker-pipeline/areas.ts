import type { Area, AreaRoute } from "../nav/types";

const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-pipeline", rest });

/** Binding and issue sit with the Sales group, beside the pipeline.
 * The page itself refuses a seat the CRM refuses (View.tsx). */
export const AREAS: readonly Area[] = [
  { id: "broker-pipeline.issue", section: "pay", group: "sales",
    label: { en: "Bind and issue", ar: "Bind and issue" },
    status: "live", archetype: "LF",
    roles: ["hr", "gm", "manager", "employee"], route: at(),
    keywords: "bind issue placement insurer policy number certificate " +
      "invoice premium paid accepted quotation broker" },
];
