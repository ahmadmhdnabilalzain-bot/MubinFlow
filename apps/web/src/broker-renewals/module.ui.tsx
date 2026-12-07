import { defineUi } from "../kernel/ui";
import { RenewalsView } from "./RenewalsView";
import { RENEWALS_SECTION } from "./routes";

export default defineUi({
  id: "broker-renewals",
  views: () => ({ [RENEWALS_SECTION]: RenewalsView }),
});
