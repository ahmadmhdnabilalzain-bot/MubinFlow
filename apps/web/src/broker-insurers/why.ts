import { money, type Explanation } from "../components/explain/types";
import type { InsurerAccount } from "./model";

const rule = (t: string) => ({ text: t, status: "convention" as const,
  statusLabel: null, citation: null });

/** "Why this figure" for still to remit: the sum, step by step. */
export function why(a: InsurerAccount): Explanation {
  return { id: `broker-insurers:toremit:${a.insurer.id}`,
    title: "Still to remit to the insurer", subject: a.insurer.name,
    summary: "The premium collected from clients, less what was already " +
      "remitted. The premium is remitted in full: the insurer pays our " +
      "commission on its statement.",
    result: { label: "Still to remit", value: money(a.toRemit) },
    inputs: [{ label: "Remitted before October: Demo history, " +
      "not in these books",
      value: money(a.history.collected),
      from: "Earlier months, simulated" }],
    rules: [rule("The premium is remitted in full. The insurer pays " +
      "our commission on its statement."),
    rule("A cancellation gives back the unused premium, so it lowers " +
      "what is to remit.")],
    steps: [
      { text: "Premium collected from clients", value: money(a.collected),
        op: "add" },
      { text: "Less: Demo history before October",
        value: money(a.history.collected), op: "less" },
      { text: "Less: released remittances in these books",
        value: money(a.inBooks), op: "less" },
      { text: "Still to remit", value: money(a.toRemit), op: "total" }],
    notComputed: ["VAT on the premium itself stays with the premium " +
      "invoices.", "Commission and its VAT are earned from the insurer's " +
      "statement, not at remittance."],
    scope: "Demo data: sample insurers and sample rates" };
}
