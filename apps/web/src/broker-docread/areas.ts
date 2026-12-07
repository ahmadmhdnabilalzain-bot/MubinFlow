import type { Area, AreaRoute } from "../nav/types";

/**
 * Navigation for the sample documents page. Under the People panel,
 * broker sector only (the module's `sectors`); the quoting seats see it.
 */
const SEATS = ["gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-docread", rest });

export const AREAS: readonly Area[] = [
  { id: "broker-docread.samples", section: "people", group: "papers",
    label: { en: "Sample documents", ar: "Sample documents" },
    status: "live", archetype: "custom", roles: SEATS,
    route: at("samples"),
    keywords: "sample documents pack download emirates id licence " +
      "registration card test certificate census vehicle list demo" },
];
