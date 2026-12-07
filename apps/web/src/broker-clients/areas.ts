import type { Area } from "../nav/types";

/**
 * Client 360 (broker edition). The producers, the account handlers, the
 * sales manager, the principal broker and the back office (HR seat) open
 * it; the IT seat does not (it sees no client or pay records). A bank,
 * insurer or sme company has no broker module, so it lists nothing.
 */
export const AREAS: readonly Area[] = [
  { id: "broker-clients.list", section: "people", group: "team",
    label: { en: "Clients", ar: "Clients" },
    status: "live", archetype: "LF",
    roles: ["gm", "manager", "employee", "hr"],
    route: { section: "broker", rest: ["clients"] },
    keywords: "client customer broker household company policy vehicle " +
      "claim renewal past due cross-sell consent 360 profile" },
];
