import { defineUi } from "../kernel/ui";
import { ComplianceRefused } from "./ComplianceView";

/**
 * The section `broker` is drawn by broker-shell (BrokerView), which finds
 * this module's page in `pages.tsx`. Only the refusal page lives here.
 */
export default defineUi({
  id: "broker-compliance",
  views: () => ({}),
  refusals: () => ({ broker: ComplianceRefused }),
});
