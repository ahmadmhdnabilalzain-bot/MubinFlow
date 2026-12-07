import { defineUi } from "../kernel/ui";
import { BrokerView } from "./BrokerView";
import { BrokerRefused } from "./Refused";

export default defineUi({
  id: "broker-shell",
  views: () => ({ broker: BrokerView }),
  refusals: () => ({ broker: BrokerRefused }),
});
