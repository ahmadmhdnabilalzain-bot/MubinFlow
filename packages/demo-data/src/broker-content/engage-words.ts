import { registerContent } from "../content-registry";

/**
 * Recognition wall wording for the broker (B2): the category a
 * colleague is thanked under and the one post that says "customer" and
 * "card". The app reads both with `content()` (engage/words.ts and
 * engage/seed-kudos.ts); the bank keeps its own words. FICTIONAL.
 */
const W = "broker";

registerContent(W, "b2.engage.words", {
  "cat.customer-care": "Client service",
});
registerContent(W, "b2.engage.kudos", {
  "kd-03": "Maria stayed with a worried client until the claim was sorted.",
});
