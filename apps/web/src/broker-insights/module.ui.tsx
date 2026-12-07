import { defineUi } from "../kernel/ui";
import { BrokerInsightsView } from "./BrokerInsightsView";

export default defineUi({
  id: "broker-insights",
  views: () => ({ "broker-insights": BrokerInsightsView }),
});
