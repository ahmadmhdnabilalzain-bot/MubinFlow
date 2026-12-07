/**
 * Broker content, DB5 (policy library). One policy the broker adds to
 * the shipped library: how gifts, payments and insurer schemes are
 * declared. Written as the company's own rules; it claims no
 * certification and quotes no law. Only the broker sees it.
 */
import { registerContent } from "../content-registry";
import type { PolicySeed } from "../wpe-policies";

const CONFLICTS: PolicySeed = {
  id: "conflicts",
  title: "Conflicts of interest and insurer relationships",
  owner: "Risk and conduct officer",
  version: "1.0",
  daysAgo: 30,
  summary: "How gifts, payments and insurer schemes are declared, and " +
    "how a recommendation stays with the client's needs.",
  sections: [
    ["1.1", "Who this covers", "This policy covers every employee, " +
      "including anyone who places cover with an insurer or quotes a " +
      "client."],
    ["1.2", "What is a conflict", "A conflict is any interest, gift or " +
      "payment that could pull a recommendation away from the client's " +
      "needs: a personal link to an insurer, a garage or a clinic, or a " +
      "payment that depends on the cover placed."],
    ["2.1", "Gifts and hospitality", "Small gifts and modest " +
      "hospitality may be accepted when declared in the app under My " +
      "requests. Cash and cash equivalents are never accepted."],
    ["2.2", "Insurer relationships", "Commission schemes, bonuses and " +
      "volume targets from an insurer are declared to the principal " +
      "broker before a placement. The recommendation follows the " +
      "client's needs and the insurer's terms, not the scheme."],
    ["3.1", "Declaring an interest", "Declare an interest in the app " +
      "within five working days of it arising. Your manager and the " +
      "risk and conduct officer review the declaration and record what was " +
      "agreed."],
    ["3.2", "Raising a concern", "Speak to your manager or the " +
      "risk and conduct officer if you think a placement was shaped by an " +
      "interest. Nobody is treated unfairly for raising a concern in " +
      "good faith."],
  ],
};

registerContent("broker", "policy.library.extra", [CONFLICTS]);
