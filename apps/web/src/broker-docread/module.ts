import { audit, defineModule, slice } from "../kernel/define";
import { docReadAudit } from "./audit";
import { AREAS } from "./areas";
import {
  DOCREAD_INITIAL,
  type DocReadAction,
  type DocReadSlice,
  reduceDocRead,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DocReadSlice {}
  interface ActionMap { "broker-docread": DocReadAction }
  interface SectionMap { "broker-docread": true }
}

const TYPES = { "broker-docread-save": true } as const;

/**
 * The broker's document reader (session DOC2). Broker sector only: a
 * paper dropped, chosen or photographed is read by the demo reader into
 * fields, checked with notes that never block, and saved on the
 * client's file with its notes. A note that says "worth checking" also
 * raises a task for the handler. The reader is the demo reader; the
 * live product uses a document-AI service.
 */
export default defineModule({
  id: "broker-docread",
  title: "Broker document reader",
  sectors: ["broker"],
  sections: ["broker-docread"],
  slices: () => [
    slice<DocReadAction>({ id: "broker-docread", initial:
      DOCREAD_INITIAL, types: TYPES, reduce: reduceDocRead }),
  ],
  areas: () => [{ group: "broker-docread", areas: AREAS }],
  audit: () => [audit<DocReadAction>(TYPES, (a, c) => docReadAudit(a, c))],
});
