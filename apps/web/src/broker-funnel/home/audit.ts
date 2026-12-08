import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { HomeAction } from "./state";

/**
 * Audit lines for the public home journey: who started a quote and what
 * was bought. The visitor has no seat, so the line says so; never a
 * card number or an address.
 */
export function homeAudit(a: HomeAction, c: AuditCtx)
  : AuditAddition | null {
  switch (a.type) {
    case "bfm-save":
      return c.make("access.online-home-started", "access",
        { kind: "online-home-quote", id: a.contact.email.trim(),
          label: `Online quote, ${a.contact.name.trim()}` },
        `${a.contact.name.trim()} started a home quote online. ` +
        "The lead and a follow-up task were made.");
    case "bfm-claim":
      return c.make("access.online-home-claim", "access",
        { kind: "home-claim", id: a.claim.policyId,
          label: `Home claim, ${a.claim.policyNo}` },
        `A home claim (${a.claim.kind}) was started in the client's ` +
        "app (Demo). The handler was given a task.");
    case "bfm-buy": {
      const who = a.buy.form.contact.name.trim();
      const sale = c.s.bfHome.sales.find((x) =>
        x.contact.email === a.buy.form.contact.email.trim());
      return c.make("access.online-home-bought", "access",
        { kind: "online-home-quote", id: sale?.id ?? who,
          label: `Online home policy, ${who}` },
        `${who} bought home cover online (Demo: nothing was charged). ` +
        "The policy was issued.");
    }
  }
}
