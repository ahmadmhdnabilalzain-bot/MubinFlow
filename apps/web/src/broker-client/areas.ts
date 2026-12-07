import type { Area } from "../nav/types";

/**
 * Client app access: broker staff send the invite. Staff roles only
 * (the client seat opens no area, nav/registry.ts roleAllows); the
 * module is on for the broker sector only.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-client.access", section: "requests", group: "mine",
    label: { en: "Client app access", ar: "Client app access" },
    status: "live", archetype: "LF", roles: ["gm", "manager", "employee"],
    route: { section: "broker-access", rest: ["clients"] },
    keywords: "client app invite portal sign in access send" },
];
