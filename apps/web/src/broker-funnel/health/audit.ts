import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { HealthAction } from "./state";

/**
 * Audit lines for the public health journey: who started a quote and
 * what was bought. The visitor has no seat, so the line says "the
 * visitor"; never a card number, a date of birth or a declaration
 * answer.
 */
export function healthAudit(a: HealthAction, c: AuditCtx)
  : AuditAddition | null {
  switch (a.type) {
    case "bfh-save":
      return c.make("access.online-health-started", "access",
        { kind: "online-health-quote", id: a.contact.email.trim(),
          label: `Online quote, ${a.contact.name.trim()}` },
        `${a.contact.name.trim()} started a health quote online. ` +
        "The lead and a follow-up task were made.");
    case "bfh-buy": {
      const who = a.buy.applicant.contact.name.trim();
      const sale = c.s.bfHealth.sales.find((x) =>
        x.contact.email === a.buy.applicant.contact.email.trim());
      return c.make("access.online-health-bought", "access",
        { kind: "online-health-quote", id: sale?.id ?? who,
          label: `Online health policy, ${who}` },
        `${who} bought health cover online (Demo: nothing was ` +
        `charged). ${sale?.review === true ? "The policy is with the " +
          "insurer for review." : "The policy was issued."}`);
    }
  }
}
