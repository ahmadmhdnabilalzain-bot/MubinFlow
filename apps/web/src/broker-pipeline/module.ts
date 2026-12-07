import { INSURERS } from "@payroll/demo-data/broker/reference";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { brokerPipelineAudit } from "./audit";
import {
  BROKER_PIPELINE_INITIAL, BROKER_PIPELINE_TYPES, reduceBrokerPipeline,
  type BrokerPipelineAction, type BrokerPipelineSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerPipelineSlice {}
  interface ActionMap { brokerPipeline: BrokerPipelineAction }
  interface SectionMap { "broker-pipeline": true }
}

const insurerName = (id: string): string =>
  INSURERS.find((i) => i.id === id)?.name ?? id;

/**
 * Broker bind and issue (W3): an accepted quotation is placed with an
 * insurer, the policy number issued, and on payment the insurance
 * certificate and the invoice made. ON for the broker sector only; it
 * moves the CRM opportunity through the broker template's stages by
 * the CRM's own actions, so the CRM's rules (gates, renewal) apply.
 */
export default defineModule({
  id: "broker-pipeline",
  title: "Broker bind and issue",
  sectors: ["broker"],
  sections: ["broker-pipeline"],
  slices: () => [
    slice<BrokerPipelineAction>({ id: "broker-pipeline",
      initial: BROKER_PIPELINE_INITIAL, types: BROKER_PIPELINE_TYPES,
      reduce: (s, a) => reduceBrokerPipeline(s, a, insurerName) }),
  ],
  areas: () => [{ group: "broker-pipeline", areas: AREAS }],
  audit: () => [audit<BrokerPipelineAction>(BROKER_PIPELINE_TYPES,
    (a, c) => brokerPipelineAudit(a, c))],
});
