import { defineUi } from "../kernel/ui";
import { StaffView } from "./StaffView";

export default defineUi({
  id: "broker-property",
  views: () => ({ "broker-property": StaffView }),
});
