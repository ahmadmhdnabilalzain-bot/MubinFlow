import { Outside } from "../shell/Outside";
import { NotOn } from "../tenant/NotOn";
import { enabled, moduleTitle } from "../tenant/modules";

const ID = "broker-shell";

/**
 * What a deep link to `#/broker/...` shows when the route guard refuses
 * the seat: "not on for your company" where the broker edition is off
 * (a bank seat never sees a broker refusal), else the standard page.
 */
export function BrokerRefused() {
  if (!enabled(ID)) return <NotOn title={moduleTitle(ID)} />;
  return <Outside />;
}
