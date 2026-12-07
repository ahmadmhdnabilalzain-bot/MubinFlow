import { defineUi } from "../kernel/ui";

/**
 * No views of its own: the page is added to the broker shell by
 * `pages.tsx` (the shell owns the `broker` route section).
 */
export default defineUi({
  id: "broker-renewals",
  views: () => ({}),
});
