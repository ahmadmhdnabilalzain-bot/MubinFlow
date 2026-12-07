import { audit, defineModule, slice } from "../../kernel/define";
import { healthAudit } from "./audit";
import {
  HEALTH_INITIAL, reduceHealth, type HealthAction, type HealthSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends HealthSlice {}
  interface ActionMap { bfHealth: HealthAction }
}

const TYPES = { "bfh-save": true, "bfh-buy": true } as const;

/**
 * The public health journey (broker edition): a visitor with a link
 * compares plans from the panel and buys online; the staff side is
 * told through the CRM and the premium book (staff.ts). On for the
 * broker sector only.
 */
export default defineModule({
  id: "broker-health-funnel",
  title: "Online health quotes",
  sectors: ["broker"],
  slices: () => [
    slice<HealthAction>({ id: "bf-health", initial: HEALTH_INITIAL,
      types: TYPES, reduce: reduceHealth }),
  ],
  audit: () => [audit<HealthAction>(TYPES, (a, c) => healthAudit(a, c))],
});
