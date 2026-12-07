import { defineUi } from "../kernel/ui";
import { CorporateRoute } from "../broker-funnel/corporate/CorporateRoute";

export default defineUi({
  id: "broker-company",
  views: () => ({ "get-quote": CorporateRoute }),
});
