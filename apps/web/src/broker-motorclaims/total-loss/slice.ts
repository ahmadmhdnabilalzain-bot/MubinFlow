import { audit, slice, type AuditDef, type SliceDef }
  from "../../kernel/define";
import { tlAudit } from "./audit";
import {
  reduceTl, TL_INITIAL, type TlAction, type TlSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends TlSlice {}
  interface ActionMap { brokerTotalLoss: TlAction }
}

export const TL_TYPES = {
  "broker-tl-seed": true, "broker-tl-financed": true, "broker-tl-doc": true,
  "broker-tl-refund": true, "broker-tl-settle": true,
  "broker-tl-close": true, "broker-tl-unsettle": true,
} as const;

/** For the module that owns the folder (W13a's module.ts): spread this
 * into `slices()` and `totalLossAuditDef()` into `audit()`. */
export function totalLossSlice(): SliceDef {
  return slice<TlAction>({ id: "broker-total-loss", initial: TL_INITIAL,
    types: TL_TYPES, reduce: reduceTl });
}

export function totalLossAuditDef(): AuditDef {
  return audit<TlAction>(TL_TYPES, (a, c) => tlAudit(a, c));
}
