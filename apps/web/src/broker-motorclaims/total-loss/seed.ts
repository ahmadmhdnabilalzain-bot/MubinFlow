import type { DocKey } from "../../motorclaims";
import type { MotorCase, SeedClaim } from "../reimburse/case";
import { figures, replacementLead } from "./settle";
import type { TlCase, TlStamp } from "./state";

/**
 * A total loss claim of the data set opens in the state the data says it
 * is in ("checklist", "settled", "closed"), with its documents and, once
 * settled, the payout on record. Pure: the first change a handler makes
 * first stores this case (`broker-tl-seed`, which writes no audit line).
 */
const DOC_OF: Record<string, DocKey> = {
  "finance-clearance-letter": "finance-clearance",
  "vehicle-cancellation-certificate": "cancellation-or-transfer",
  "spare-keys": "spare-keys",
};

const dayOf = (c: SeedClaim, state: string): string => {
  const h = c.history?.find((x) => x.status === state);
  return h === undefined ? c.filedOn ?? "" : h.at.slice(0, 10);
};

export function seedTl(k: MotorCase): TlCase | null {
  const c = k.seed;
  if (c?.motor === undefined) return null;
  if (c.motor.route !== undefined && c.motor.route !== "total-loss") {
    return null;
  }
  const status = c.status ?? "";
  const docs: Partial<Record<DocKey, boolean>> = {};
  for (const d of c.motor.documents) {
    const key = DOC_OF[d.kind];
    if (key !== undefined) docs[key] = d.present;
  }
  const started = ["checklist", "settled", "closed"].includes(status);
  const settled = status === "settled" || status === "closed";
  const stamp = (state: string): TlStamp => ({
    by: c.handler ?? "claims-officer", role: "employee",
    on: dayOf(c, state) });
  const on = stamp("settled").on;
  return {
    financed: !started ? null : k.financeCompany !== undefined
      ? k.financeCompany !== null : c.motor.documents.some((d) =>
        d.kind === "finance-clearance-letter"),
    docs, refund: "refund",
    settled: !settled ? null : { ...stamp("settled"),
      payout: figures(k, on).payout.payout,
      unusedPremium: figures(k, on).unused.amount, refund: "refund",
      lead: replacementLead(k, on) },
    closed: status === "closed" ? stamp("closed") : null,
  };
}
