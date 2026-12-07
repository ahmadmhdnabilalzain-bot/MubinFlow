import type { Role } from "../demo/state";
import type { Area } from "../nav/types";
import { EN } from "./words";

/**
 * The seats that run campaigns: the principal broker and the sales
 * team manager. Producers and back office do not see them. A bank seat
 * never gets the page: the module is for the broker sector only.
 */
export const SEATS: readonly Role[] = ["gm", "manager"];

export const AREAS: readonly Area[] = [
  { id: "broker-campaigns.list", section: "people", group: "team",
    label: { en: EN.label, ar: EN.label }, status: "live",
    archetype: "LF", roles: SEATS, module: "broker-campaigns",
    route: { section: "broker-campaigns", rest: [] },
    keywords: "campaign marketing message whatsapp email sms link " +
      "audience consent results conversion quotes online broker" },
];
