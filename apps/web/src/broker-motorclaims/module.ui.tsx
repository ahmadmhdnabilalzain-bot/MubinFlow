import { defineUi } from "../kernel/ui";
import { ClaimsView } from "./ClaimsView";

export default defineUi({
  id: "broker-motorclaims",
  views: () => ({ "broker-motorclaims": ClaimsView }),
});
