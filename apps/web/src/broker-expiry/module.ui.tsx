import { defineUi } from "../kernel/ui";
import { BrokerExpiryView } from "./View";

export default defineUi({
  id: "broker-expiry",
  views: () => ({ "broker-expiry": BrokerExpiryView }),
});
