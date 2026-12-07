import { defineUi } from "../kernel/ui";

/**
 * No views of its own: the page is added to the broker shell by
 * `pages.tsx`, because one module may not claim the `broker` section
 * twice (the shell owns it).
 */
export default defineUi({
  id: "broker-compliance",
  views: () => ({}),
});
