import { defineModule } from "../kernel/define";
import { AREAS } from "./areas";

declare module "../demo/state" {
  interface SectionMap { "broker-insights": true }
}

/**
 * Broker dashboards and scoring (broker edition, W10): the book of
 * business and its growth, insurer profitability, retention, cash flow
 * by line, lead scores, renewal risk and the cross-sell list, each
 * figure with its working. On for a broker company only (`sectors`);
 * a bank, an insurer and a small company have no such page. Read only:
 * it owns no state and no action, and the scores are plain sample rules,
 * not a statistical model. It owns the section `#/broker-insights`.
 */
export default defineModule({
  id: "broker-insights",
  title: "Book and scores",
  sectors: ["broker"],
  sections: ["broker-insights"],
  areas: () => [{ group: "broker-insights", areas: AREAS }],
});
