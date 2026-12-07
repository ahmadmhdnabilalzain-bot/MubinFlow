import { defineUi } from "../kernel/ui";
import { QuotesView } from "./QuotesView";

export default defineUi({
  id: "broker-quotes",
  views: () => ({ "broker-quotes": QuotesView }),
});
