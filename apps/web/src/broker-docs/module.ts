import { audit, defineModule, slice } from "../kernel/define";
import { brokerDocsAudit } from "./audit";
import { AREAS } from "./areas";
import {
  BROKER_DOCS_INITIAL,
  type BrokerDocsAction,
  type BrokerDocsSlice,
  reduceBrokerDocs,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BrokerDocsSlice {}
  interface ActionMap { "broker-docs": BrokerDocsAction }
  interface SectionMap { "broker-docs": true }
}

const TYPES = {
  "broker-docs-file": true, "broker-docs-file-undo": true,
  "broker-docs-onboard": true,
} as const;

/**
 * Broker documents and onboarding (session W4). Broker sector only: a
 * scan reads a sample registration card, Emirates ID or driving licence
 * into fields with a mark, and the handler checks each one before it is
 * filed on the client's record. A client whose opportunity has reached
 * binding gets an onboarding checklist: intake questionnaire, welcome
 * pack and the documents still missing. Every send is simulated.
 */
export default defineModule({
  id: "broker-docs",
  title: "Broker documents and onboarding",
  sectors: ["broker"],
  sections: ["broker-docs"],
  slices: () => [
    slice<BrokerDocsAction>({ id: "broker-docs", initial:
      BROKER_DOCS_INITIAL, types: TYPES, reduce: reduceBrokerDocs }),
  ],
  areas: () => [{ group: "broker-docs", areas: AREAS }],
  audit: () => [audit<BrokerDocsAction>(TYPES, (a, c) =>
    brokerDocsAudit(a, c))],
});
