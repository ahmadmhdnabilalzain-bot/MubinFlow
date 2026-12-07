import { money, text, type Explanation } from "../components/explain/types";
import type { InsurerAccount } from "./model";

const rule = (t: string) => ({ text: t, status: "convention" as const,
  statusLabel: null, citation: null });

/** "Why this figure" for still to remit: the sum, step by step. */
export function why(a: InsurerAccount): Explanation {
  return { id: `broker-insurers:toremit:${a.insurer.id}`,
    title: "Still to remit to the insurer", subject: a.insurer.name,
    summary: "The premium collected from clients, less the commission " +
      "the broker keeps, the VAT on it and what was already remitted.",
    result: { label: "Still to remit", value: money(a.toRemit) },
    inputs: [{ label: "Months already remitted (Demo history)",
      value: money(a.history.net), from: "Earlier months, simulated" },
    { label: "Commission rate", value: text("By line of cover, from " +
      "the insurer's terms"), from: `${a.insurer.name}, rate card` }],
    rules: [rule("The broker keeps the commission on the premium it " +
      "collects, and the 5% VAT on that commission, and remits the rest."),
    rule("A cancellation gives back the unused premium and the " +
      "commission on it.")],
    steps: [
      { text: "Premium collected from clients", value: money(a.collected),
        op: "add" },
      { text: "Less: commission kept", value: money(a.commission),
        op: "less" },
      { text: "Less: 5% VAT on that commission", value: money(a.vat),
        op: "less" },
      { text: "Less: already remitted", value: money(a.remitted),
        op: "less" },
      { text: "Still to remit", value: money(a.toRemit), op: "total" }],
    notComputed: ["VAT on the premium itself stays with the premium " +
      "invoices."], scope: "Demo data: sample insurers and sample rates" };
}
