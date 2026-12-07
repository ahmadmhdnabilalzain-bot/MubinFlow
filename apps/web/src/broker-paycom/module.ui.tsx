import { defineUi } from "../kernel/ui";
import { PerformanceView } from "./View";

export default defineUi({
  id: "broker-paycom",
  views: () => ({ "broker-performance": PerformanceView }),
});
