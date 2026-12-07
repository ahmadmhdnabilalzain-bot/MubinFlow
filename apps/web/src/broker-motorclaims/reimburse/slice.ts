import { audit, slice, type AuditDef, type SliceDef }
  from "../../kernel/define";
import { reimbAudit } from "./audit";
import {
  REIMB_INITIAL, reduceReimb, type ReimbAction, type ReimbSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends ReimbSlice {}
  interface ActionMap { brokerReimb: ReimbAction }
}

export const REIMB_TYPES = {
  "broker-reimb-seed": true, "broker-reimb-agreement": true,
  "broker-reimb-doc": true, "broker-reimb-submit": true,
  "broker-reimb-reply": true, "broker-reimb-unsubmit": true,
} as const;

/** For the module that owns the folder (W13a's module.ts): spread this
 * into `slices()` and `reimbAuditDef()` into `audit()`. */
export function reimbSlice(): SliceDef {
  return slice<ReimbAction>({ id: "broker-reimb",
    initial: REIMB_INITIAL, types: REIMB_TYPES, reduce: reduceReimb });
}

export function reimbAuditDef(): AuditDef {
  return audit<ReimbAction>(REIMB_TYPES, (a, c) => reimbAudit(a, c));
}
