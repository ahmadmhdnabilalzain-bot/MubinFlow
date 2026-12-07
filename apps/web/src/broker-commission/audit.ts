import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { RESOLUTION_WORD } from "./model";
import type { BrokerComAction } from "./state";

/**
 * The audit line for a step on an insurer's commission statement: who
 * did what to which policy or statement. Never an amount. An undo is
 * its own line (the trail is append only).
 */
export function brokerComAudit(a: BrokerComAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "broker-commission", id: a.statementId,
    label: `Commission statement ${a.statementId}` };
  const make = (code: string, text: string): AuditAddition =>
    c.make(`pay.broker-commission-${code}`, "pay", subject,
      `${c.who} ${text}`);
  switch (a.type) {
    case "broker-com-resolve":
      return make("resolved", `resolved the line on policy ${a.policyNo}: ` +
        `${RESOLUTION_WORD[a.kind].toLowerCase()}.`);
    case "broker-com-unresolve":
      return make("resolution-undone", "took back the step on policy " +
        `${a.policyNo}.`);
    case "broker-com-sign":
      return make("signed", "signed off the insurer's statement.");
    case "broker-com-unsign":
      return make("sign-off-undone", "took back the sign-off of the " +
        "insurer's statement.");
    case "broker-com-receive":
      return make("received", "marked the insurer's commission as " +
        "received.");
    case "broker-com-unreceive":
      return make("receipt-undone", "took back the mark that the " +
        "insurer's commission was received.");
  }
}
