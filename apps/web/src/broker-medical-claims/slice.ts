import { audit, slice, type AuditDef, type SliceDef }
  from "../kernel/define";
import { medAudit } from "./audit";
import {
  MED_INITIAL, reduceMed, type MedAction, type MedSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends MedSlice {}
  interface ActionMap { brokerMedical: MedAction }
}

export const MED_TYPES = { "broker-medical-step": true } as const;

export function medSlice(): SliceDef {
  return slice<MedAction>({ id: "broker-medical", initial: MED_INITIAL,
    types: MED_TYPES, reduce: reduceMed });
}

export function medAuditDef(): AuditDef {
  return audit<MedAction>(MED_TYPES, (a, c) => medAudit(a, c));
}
