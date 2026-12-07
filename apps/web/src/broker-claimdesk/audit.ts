import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { DeskAction } from "./state";

/**
 * The audit line for a step on the claims desk: who did what to which
 * claim. Never an amount and never a client's name (the claim number is
 * the subject). An undo is its own line (the trail is append only).
 */
export function deskAudit(a: DeskAction, c: AuditCtx)
  : AuditAddition | null {
  const claim = (id: string): AuditAddition["subject"] => ({
    kind: "broker-claim", id, label: `Claim ${id}` });
  const make = (code: string, id: string, text: string): AuditAddition =>
    c.make(`people.broker-claimdesk-${code}`, "people", claim(id),
      `${c.who} ${text}`);
  switch (a.type) {
    case "broker-claimdesk-dispatch":
      return make("dispatched", a.dispatch.claimId, "sent the claim " +
        "notification to the insurer's claims desk (simulated)" +
        (a.dispatch.missing.length === 0 ? "." : `, with ${
          a.dispatch.missing.length} papers still to follow.`));
    case "broker-claimdesk-undispatch":
      return make("dispatch-undone", a.claimId, "took back the claim " +
        "notification.");
    case "broker-claimdesk-followup":
      return make("followed-up", a.followUp.claimId, "sent a polite " +
        "follow-up to the insurer (simulated).");
    case "broker-claimdesk-call":
      return make("called", a.call.claimId, "logged a call to the " +
        "insurer about the claim.");
    case "broker-claimdesk-file":
      return make("reply-filed", a.filed.claimId, "filed an insurer " +
        "reply on the claim by hand.");
    case "broker-claimdesk-unfile":
      return make("reply-unfiled", a.messageId, "took back a reply " +
        "filed by hand.");
    case "broker-claimdesk-target":
      return c.make("setup.broker-claimdesk-target-changed", "setup",
        { kind: "broker-claimdesk-settings", id: a.edit.insurerId,
          label: "Claims desk follow-up targets" },
        `${c.who} changed a follow-up target: ${a.edit.what}.`);
    case "broker-claimdesk-target-undo":
      return c.make("setup.broker-claimdesk-target-undone", "setup",
        { kind: "broker-claimdesk-settings", id: String(a.id),
          label: "Claims desk follow-up targets" },
        `${c.who} took back a follow-up target change.`);
  }
}
