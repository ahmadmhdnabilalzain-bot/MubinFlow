import { defineUi } from "../kernel/ui";
import { BrokerPipelineView } from "./View";

export default defineUi({
  id: "broker-pipeline",
  views: () => ({ "broker-pipeline": BrokerPipelineView }),
});
