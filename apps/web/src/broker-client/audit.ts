import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { brokerBook } from "./viewer";
import { inviteByToken, type BrokerClientAction } from "./state";

/**
 * Audit lines for the client's app invite (W15a): who sent it, when
 * the client opened it and when they finished set-up. Never a
 * password, a code or a token.
 */
export function brokerClientAudit(a: BrokerClientAction, c: AuditCtx)
  : AuditAddition | null {
  const nameOf = (id: string): string =>
    brokerBook().clients.find((x) => x.id === id)?.name ?? id;
  const make = (code: string, id: string, text: string): AuditAddition =>
    c.make(`access.broker-client-invite-${code}`, "access",
      { kind: "broker-client-invite", id,
        label: `App invite, ${nameOf(id)}` }, text);
  switch (a.type) {
    case "broker-invite-send":
      return make("sent", a.clientId,
        `${c.who} sent the app invite to ${nameOf(a.clientId)}.`);
    case "broker-invite-open": {
      const inv = inviteByToken(c.s, a.token);
      return inv === null ? null : make("opened", inv.clientId,
        `${nameOf(inv.clientId)} opened the app invite.`);
    }
    case "broker-invite-setup": {
      const inv = inviteByToken(c.s, a.token);
      return inv === null ? null : make("set-up", inv.clientId,
        `${nameOf(inv.clientId)} set up sign-in for the app.`);
    }
  }
}
