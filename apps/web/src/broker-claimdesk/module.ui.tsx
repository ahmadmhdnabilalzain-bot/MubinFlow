import { defineUi } from "../kernel/ui";
import { DeskView } from "./DeskView";

export default defineUi({
  id: "broker-claimdesk",
  views: () => ({ "broker-claimdesk": DeskView }),
});
