import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { CampaignsAction } from "./state";

/**
 * The audit line for a campaign action. It names the seat's person and
 * a count, never a message text, a client's name or an amount.
 */
export function campaignsAudit(a: CampaignsAction, c: AuditCtx)
  : AuditAddition | null {
  switch (a.type) {
    case "broker-campaign-send":
      return c.make("pay.broker-campaign-sent", "pay",
        { kind: "broker-campaign", id: "campaign", label: "Campaign" },
        `${c.who} sent a campaign to ${a.campaign.recipients.length} ` +
        "people. Simulated: nothing left the app.");
    case "broker-campaign-followup":
      return c.make("pay.broker-campaign-followup", "pay",
        { kind: "broker-campaign", id: a.campaignId, label: "Campaign" },
        `${c.who} made ${a.people.length} follow-up tasks for a ` +
        "campaign.");
    case "broker-campaign-followup-done":
      return c.make("pay.broker-campaign-followup-done", "pay",
        { kind: "broker-campaign", id: a.id, label: "Campaign" },
        `${c.who} finished a campaign follow-up.`);
    case "broker-campaign-event":
      return null;
  }
}
