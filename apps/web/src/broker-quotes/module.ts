import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { bqAudit } from "./audit";
import {
  BQ_INITIAL, reduceBq, type BqAction, type BrokerQuotesSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerQuotesSlice {}
  interface ActionMap { "broker-quotes": BqAction }
  interface SectionMap { "broker-quotes": true }
}

const TYPES = { "bq-put": true, "bq-undo": true, "bq-template-add": true,
  "bq-template-delete": true } as const;

/**
 * The quotation builder (broker edition). On for a broker only
 * (`sectors`); hidden for the bank, insurer and small company. It
 * quotes a client's risk to a sample insurer panel and records the
 * client's choice. It binds, issues and pays nothing: a quotation is an
 * offer. Reached at `#/broker/quotes`.
 */
export default defineModule({
  id: "broker-quotes",
  title: "Quotations",
  sectors: ["broker"],
  sections: ["broker-quotes"],
  slices: () => [
    slice<BqAction>({ id: "broker-quotes",
      initial: { brokerQuotes: BQ_INITIAL }, types: TYPES,
      reduce: reduceBq }),
  ],
  areas: () => [{ group: "broker-quotes", areas: AREAS }],
  audit: () => [audit<BqAction>(TYPES, (a, c) => bqAudit(a, c))],
});
