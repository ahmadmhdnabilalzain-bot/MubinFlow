import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { CHANNEL_WORD } from "./timeline";
import type { BrokerCommsAction } from "./state";

/**
 * The audit line for a message the broker sent (or a call it logged).
 * It names the channel and the seat's person, never the message text,
 * the client's name or any amount.
 */
export function brokerCommsAudit(a: BrokerCommsAction, c: AuditCtx)
  : AuditAddition {
  if (a.type === "broker-comms-receive") {
    return c.make("people.broker-message-received", "people",
      { kind: "broker-client", id: a.clientId, label: "Client message" },
      `${c.who} wrote to their account handler in the client app. ` +
      "A task was made for the handler.");
  }
  const m = a.message;
  const what = m.channel === "call"
    ? "logged a call with a client"
    : `sent a ${CHANNEL_WORD[m.channel]} message to a client`;
  return c.make("people.broker-message-sent", "people",
    { kind: "broker-client", id: m.clientId, label: "Client message" },
    `${c.who} ${what}. Simulated: nothing left the app.`);
}
