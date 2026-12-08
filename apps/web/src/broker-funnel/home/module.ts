import { audit, defineModule, slice } from "../../kernel/define";
import { homeAudit } from "./audit";
import {
  HOME_INITIAL, reduceHome, type HomeAction, type HomeSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends HomeSlice {}
  interface ActionMap { bfHome: HomeAction }
}

const TYPES = { "bfm-save": true, "bfm-buy": true,
  "bfm-claim": true } as const;

/**
 * The public home insurance journey (broker edition): a visitor with a
 * link describes the home, gets quotes from the Demo insurers side by
 * side and buys online; the staff side is told through the CRM and the
 * premium book (actions.ts). On for the broker sector only.
 */
export default defineModule({
  id: "broker-home-funnel",
  title: "Online home quotes",
  sectors: ["broker"],
  slices: () => [
    slice<HomeAction>({ id: "bf-home", initial: HOME_INITIAL,
      types: TYPES, reduce: reduceHome }),
  ],
  audit: () => [audit<HomeAction>(TYPES, (a, c) => homeAudit(a, c))],
});
