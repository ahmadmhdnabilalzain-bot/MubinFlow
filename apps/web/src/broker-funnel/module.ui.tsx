import { defineUi } from "../kernel/ui";
import { Journey } from "./Journey";

export default defineUi({
  id: "broker-funnel",
  views: () => ({ "get-quote": Journey }),
});
