import { defineUi } from "../kernel/ui";
import { ComplianceView } from "./ComplianceView";

export default defineUi({
  id: "broker-compliance",
  views: () => ({ broker: ComplianceView }),
});
