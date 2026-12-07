import { defineUi } from "../kernel/ui";
import { BrokerCommissionView } from "./View";

export default defineUi({
  id: "broker-commission",
  views: () => ({ "broker-commissions": BrokerCommissionView }),
});
