import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerMcAction } from "./state";

/**
 * One audit line per step on a motor claim: who did what to which
 * claim. Never an amount, a client's name or a document number. The
 * step's own plain line (made in flow.ts) is the text.
 */
export function brokerMcAudit(a: BrokerMcAction, c: AuditCtx)
  : AuditAddition | null {
  return c.make(`pay.broker-motorclaim-${a.step}`, "pay",
    { kind: "broker-motor-claim", id: a.next.id,
      label: `Motor claim ${a.next.claimNo}` },
    `${c.who} ${a.what}.`);
}
