import { defineUi } from "../kernel/ui";

/** The company pages are mounted by the client shell (broker-client)
 * and the public quote route (broker-funnel, `#/get-quote/<line>`). */
export default defineUi({
  id: "broker-company",
  views: () => ({}),
});
