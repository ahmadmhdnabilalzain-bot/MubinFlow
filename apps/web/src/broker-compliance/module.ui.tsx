import { defineUi } from "../kernel/ui";
import { ComplianceRefused, ComplianceView } from "./ComplianceView";

export default defineUi({
  id: "broker-compliance",
  views: () => ({ broker: ComplianceView }),
  refusals: () => ({ broker: ComplianceRefused }),
});
