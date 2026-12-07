import { defineUi } from "../kernel/ui";
import { BrokerRefused, BrokerView } from "./BrokerView";

export default defineUi({
  id: "broker-shell",
  views: () => ({ broker: BrokerView }),
  refusals: () => ({ broker: BrokerRefused }),
});
