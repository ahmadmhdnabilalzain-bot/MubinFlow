import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BkRemitAction } from "./state";

/** The audit line for a remittance step: who did what, never an amount. */
export function bkRemitAudit(a: BkRemitAction, c: AuditCtx)
  : AuditAddition | null {
  const id = a.type === "bkremit-prepare" ? a.insurerId : a.id;
  const subject = { kind: "broker-remittance", id,
    label: `Premium remittance ${id}` };
  const make = (code: string, text: string): AuditAddition =>
    c.make(`pay.broker-remittance-${code}`, "pay", subject,
      `${c.who} ${text}`);
  switch (a.type) {
    case "bkremit-prepare":
      return make("prepared", "prepared a premium remittance to an " +
        `insurer for ${a.month} (a Demo payment file).`);
    case "bkremit-release":
      return make("released", "released the premium remittance. " +
        "Nothing was paid: this is the Demo.");
    case "bkremit-unprepare":
      return make("prepare-undone", "took back a prepared premium " +
        "remittance.");
    case "bkremit-unrelease":
      return make("release-undone", "took back the release of a premium " +
        "remittance.");
  }
}
