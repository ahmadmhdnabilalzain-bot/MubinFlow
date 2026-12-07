import { useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import type { ViewProps } from "../views";
import { maySeePerformance } from "./access";
import { Performance } from "./Performance";

/** `#/broker-performance`: the principal broker and the sales team
 * manager only; every other seat is refused. */
export function PerformanceView(_p: ViewProps) {
  const { state } = useDemo();
  return maySeePerformance(state) ? <Performance /> : <Outside />;
}
