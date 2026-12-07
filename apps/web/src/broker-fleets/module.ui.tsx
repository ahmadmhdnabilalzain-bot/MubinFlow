import { defineUi } from "../kernel/ui";
import { FleetsView } from "./FleetsView";

export default defineUi({
  id: "broker-fleets",
  views: () => ({ "broker-fleets": FleetsView }),
});
