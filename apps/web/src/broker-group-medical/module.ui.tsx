import { defineUi } from "../kernel/ui";
import { GroupMedicalView } from "./GroupMedicalView";

export default defineUi({
  id: "broker-group-medical",
  views: () => ({ "broker-group-medical": GroupMedicalView }),
});
