import { defineUi } from "../kernel/ui";
import { BkPremView } from "./View";

export default defineUi({
  id: "broker-premiums",
  views: () => ({ bkprem: BkPremView }),
});
