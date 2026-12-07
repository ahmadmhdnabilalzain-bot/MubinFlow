import { defineUi } from "../kernel/ui";
import { BrokerDocsView } from "./BrokerDocsView";

export default defineUi({
  id: "broker-docs",
  views: () => ({ "broker-docs": BrokerDocsView }),
});
