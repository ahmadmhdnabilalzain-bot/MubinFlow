import type { DocKey } from "../../motorclaims";
import type { MotorCase, SeedClaim } from "./case";
import type { ReimbCase } from "./state";
import { packetRef } from "./state";

/**
 * A cash reimbursement claim of the data set opens in the state the data
 * says it is in ("packet sent", "paid", ...), not at the start. Pure:
 * the first change a handler makes first stores this case (the
 * `broker-reimb-seed` step, which writes no audit line), so the rest of
 * the case is never lost.
 */
const DOC_OF: Record<string, readonly DocKey[]> = {
  "police-report": ["police-report"],
  "tax-invoices": ["tax-invoices"],
  "proof-of-payment": ["proof-of-payment"],
  "before-after-photos": ["before-photos", "after-photos"],
  "iban-certificate": ["iban-certificate"],
};

const SENT = ["packet-sent", "insurer-reviewing", "paid", "declined"];
const ANSWERED = ["insurer-reviewing", "paid", "declined"] as const;

const dayOf = (c: SeedClaim, state: string): string => {
  const h = c.history?.find((x) => x.status === state);
  return h === undefined ? c.filedOn ?? "" : h.at.slice(0, 10);
};

/** The case the data set describes, or null when it says nothing about
 * a cash reimbursement. */
export function seedReimb(k: MotorCase): ReimbCase | null {
  const c = k.seed;
  if (c?.motor === undefined) return null;
  if (c.motor.route !== undefined && c.motor.route !== "reimbursement") {
    return null;
  }
  const docs: Partial<Record<DocKey, boolean>> = {};
  for (const d of c.motor.documents) {
    for (const key of DOC_OF[d.kind] ?? []) docs[key] = d.present;
  }
  const status = c.status ?? "";
  const sent = SENT.includes(status);
  const by = c.handler ?? "claims-officer";
  const ref = c.motor.packetRef ?? packetRef(k.claimNo, 0);
  const answer = ANSWERED.find((a) => a === status);
  return {
    agreement: sent ? true : null,
    docs,
    submitted: sent ? { by, role: "employee", on: dayOf(c, "packet-sent"),
      ref } : null,
    reply: answer === undefined ? null : { by, role: "employee",
      on: dayOf(c, answer), state: answer },
    sends: sent ? 1 : 0,
  };
}
