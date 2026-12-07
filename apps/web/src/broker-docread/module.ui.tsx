import { defineUi } from "../kernel/ui";
import { DocReadView } from "./DocReadView";

export default defineUi({
  id: "broker-docread",
  views: () => ({ "broker-docread": DocReadView }),
});
