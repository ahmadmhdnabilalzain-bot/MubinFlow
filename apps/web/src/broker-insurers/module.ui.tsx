import { defineUi } from "../kernel/ui";
import { BrokerInsurersView } from "./View";

export default defineUi({
  id: "broker-insurers",
  views: () => ({ "broker-insurers": BrokerInsurersView }),
});
