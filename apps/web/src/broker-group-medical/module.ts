import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerGmAudit } from "./audit";
import {
  BROKER_GM_INITIAL,
  type BrokerGmAction,
  type BrokerGmSlice,
  reduceBrokerGm,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerGmSlice {}
  interface ActionMap { "broker-gm": BrokerGmAction }
  interface SectionMap { "broker-group-medical": true }
}

const TYPES = {
  "broker-gm-add": true, "broker-gm-leave": true, "broker-gm-undo": true,
  "broker-gm-advance": true,
  "broker-gm-upload": true, "broker-gm-upload-undo": true,
} as const;

/**
 * Group medical (broker module). On by default for a broker only
 * (`sectors`); a bank, an insurer or a small company never sees it.
 * It records a company's members, the changes during the policy year
 * as endorsements with the pro-rata premium worked out in whole fils,
 * and the cover and visa dates that need a decision. It sends nothing
 * to an insurer and states no rule of any authority.
 */
export default defineModule({
  id: "broker-group-medical",
  title: "Group medical",
  sectors: ["broker"],
  sections: ["broker-group-medical"],
  slices: () => [
    slice<BrokerGmAction>({ id: "broker-gm", initial: BROKER_GM_INITIAL,
      types: TYPES, reduce: reduceBrokerGm }),
  ],
  areas: () => [{ group: "broker-group-medical", areas: AREAS }],
  audit: () => [audit<BrokerGmAction>(TYPES, (a, c) =>
    brokerGmAudit(a, c))],
});
