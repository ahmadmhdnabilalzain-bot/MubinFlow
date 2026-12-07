import { registerContent } from "../content-registry";

/**
 * People wording for the broker (B2): the grade text and the dotted
 * reporting line that say "branch" or "customer". Read with
 * `content(key, shipped)` where the text is built (grades.ts); the
 * bank's shipped words stay in the owning module. FICTIONAL.
 */
const W = "broker";

// grades.ts LEVELS: grade 7
registerContent(W, "b2.grade.7", "Runs a team, an office or a client " +
  "book and answers for its results.");
// grades.ts DOTTED: the AML analyst's second line, by job key
registerContent(W, "b2.dotted.aml-analyst", "client risk reviews");
