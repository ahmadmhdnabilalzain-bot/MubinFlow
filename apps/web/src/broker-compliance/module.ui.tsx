import { defineUi } from "../kernel/ui";
import { ComplianceRefused } from "./ComplianceView";

export default defineUi({
  id: "broker-compliance",
  refusals: () => ({ broker: ComplianceRefused }),
});
