import type { Role } from "../demo/state";
import type { Area } from "../nav/types";
import { EN } from "./words";

/**
 * The broker's sales and account seats (the principal broker, the
 * sales manager and producers and account handlers). Back office and
 * HR do not see client conversations. A bank seat never gets these:
 * the module is for the broker sector only (`sectors` in module.ts).
 */
export const SEATS: readonly Role[] = ["gm", "manager", "employee"];

/** Shown in the Me panel, under the group "messages". */
export const AREAS: readonly Area[] = [
  { id: "broker-comms.inbox", section: "me", group: "messages",
    label: { en: EN.inboxLabel, ar: EN.inboxLabel }, status: "live",
    archetype: "LF", roles: SEATS, module: "broker-comms",
    route: { section: "broker-comms", rest: ["client"] },
    keywords: "client messages timeline call sms email whatsapp chat " +
      "consent recording broker conversation" },
  { id: "broker-comms.templates", section: "me", group: "messages",
    label: { en: EN.templatesLabel, ar: EN.templatesLabel },
    status: "live", archetype: "LF", roles: SEATS, module: "broker-comms",
    route: { section: "broker-comms", rest: ["templates"] },
    keywords: "message templates renewal reminder documents needed claim " +
      "update standard text broker" },
];
