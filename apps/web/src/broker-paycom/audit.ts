import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerPayComAction } from "./state";

/**
 * The audit line for commission added to the pay run: who did it and
 * how many people it covers. Never an amount. The undo is its own line.
 */
export function brokerPayComAudit(a: BrokerPayComAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "broker-pay-commission", id: "2026-10",
    label: "Commission on the October pay run" };
  switch (a.type) {
    case "bpc-add":
      return c.make("pay.broker-commission-added", "pay", subject,
        `${c.who} added the October commission to the pay run for ` +
        `${a.lines.length} people.`);
    case "bpc-undo":
      return c.make("pay.broker-commission-removed", "pay", subject,
        `${c.who} took the October commission off the pay run.`);
  }
}
