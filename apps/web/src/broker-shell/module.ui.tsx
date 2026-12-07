import { defineUi } from "../kernel/ui";
import { BrokerView } from "./BrokerView";

export default defineUi({
  id: "broker-shell",
  views: () => ({ broker: BrokerView }),
});
