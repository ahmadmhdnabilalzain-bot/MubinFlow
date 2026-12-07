import { count, money, type Explanation } from "../components/explain/types";
import { LINE_WORD, type PayeeStatement } from "../broker-commission/model";
import type { PayComLine } from "./state";
import { totalOf } from "./model";

const SCOPE = "Demo data: sample insurers and sample rates";

/**
 * "Why this figure" for one person's Commission line on the pay run:
 * the shares of the lines on their statement, added up (the same lines
 * the Producer commission page lists).
 */
export function lineWhy(l: PayComLine, name: string,
  statement: PayeeStatement | undefined): Explanation {
  return { id: `broker-paycom:line:${l.slot}`,
    title: "Commission on the October pay", subject: name,
    summary: "The shares of every line an insurer paid on this person's " +
      "policies in October, added up. It is added to their pay as one " +
      "Commission line.",
    result: { label: "Commission", value: money(totalOf([l])) },
    inputs: [{ label: "Lines on their statement",
      value: count(l.lines, l.lines === 1 ? "line" : "lines"),
      from: "Producer commission, October" }],
    rules: [{ text: "Each line is split by the shares on file between " +
      "the producer, the account handler and the agency.",
    status: "convention", statusLabel: null, citation: null }],
    steps: [...(statement?.lines ?? []).map((x) => ({
      text: `${x.policyNo}, ${LINE_WORD[x.kind]}`, value: money(x.share),
      op: "add" as const })),
    { text: "Commission", value: money(totalOf([l])), op: "total" }],
    notComputed: ["Pension on commission is not worked out in " +
      "this demo."], scope: SCOPE };
}
