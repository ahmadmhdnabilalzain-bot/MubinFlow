import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerConsentAction } from "./state";
import { CHANNEL_WORD, PURPOSE_WORD } from "./words";

/**
 * The audit line for a consent answer. It names the purpose and the
 * channel, never the client's name, phone or any detail of the client.
 * The subject kind is broker-prefixed so the broker's activity view
 * can pick these lines out of the one trail.
 */
export function brokerConsentAudit(a: BrokerConsentAction,
  c: AuditCtx): AuditAddition {
  const verb = a.granted ? "recorded" : "recorded a withdrawal of";
  return c.make("broker.consent-recorded", "people",
    { kind: "broker-consent", id: a.clientId, label: "Client consent" },
    `${c.who} ${verb} ${PURPOSE_WORD[a.purpose]} consent, ` +
    `taken by ${CHANNEL_WORD[a.channel]}.`);
}
