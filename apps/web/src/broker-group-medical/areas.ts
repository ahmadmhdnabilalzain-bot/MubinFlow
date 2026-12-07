import type { Area, AreaRoute } from "../nav/types";
import { liveEndorsements } from "./census";
import { MAY_OPEN } from "./seats";

/**
 * Group medical (broker module `broker-group-medical`): the census,
 * endorsements and dates to act on, per company client. The principal
 * broker, the sales manager and the account handlers open it; the HR
 * and IT seats do not (it holds premiums and members' papers). English
 * only for now: Arabic is parked, so the Arabic label repeats it.
 */
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-group-medical", rest });

export const AREAS: readonly Area[] = [
  { id: "broker-group-medical.companies", section: "people",
    group: "papers",
    label: { en: "Group medical", ar: "Group medical" },
    status: "live", archetype: "LF", roles: MAY_OPEN, noIt: true,
    route: at(),
    count: (c) => c.state.role === "hr" ? null
      : (liveEndorsements(c.state).length || null),
    keywords: "group medical census members dependants endorsement " +
      "joiner leaver newborn pro rata premium visa emirates id cover " +
      "company employees upload csv" },
];

