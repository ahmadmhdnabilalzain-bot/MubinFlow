import type { Area } from "../nav/types";
import { MEDICAL_ROLES } from "./access";

/**
 * The one navigation entry: a link under Requests for the broker seats
 * that may open it. The route opens section `broker-medical-claims`
 * (`#/broker-medical-claims`); the section and its view are registered
 * in module.ts and module.ui.tsx.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-medical-claims.list", section: "requests", group: "mine",
    label: { en: "Medical claims", ar: "Medical claims" },
    status: "live", archetype: "LF", roles: MEDICAL_ROLES,
    route: { section: "broker-medical-claims" },
    keywords: "medical claim reimbursement pre-authorisation pre-auth " +
      "administrator TPA hospital broker follow-up status" },
];
