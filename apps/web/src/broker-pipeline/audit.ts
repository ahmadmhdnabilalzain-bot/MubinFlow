import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { world } from "../crm/world";
import type { BrokerPipelineAction } from "./state";

/**
 * The audit line for a step of binding and issue: who placed, issued or
 * recorded the premium for which opportunity. Never an amount.
 */
export function brokerPipelineAudit(a: BrokerPipelineAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.crm);
  const plc = a.type === "broker-pipeline-place" ? undefined
    : c.s.brokerPipeline.placements.find((x) => x.id === a.id);
  const oppId = a.type === "broker-pipeline-place" ? a.oppId
    : plc?.oppId ?? "";
  const name = w.opps.find((o) => o.id === oppId)?.name ?? "An opportunity";
  const subject = { kind: "crm-opportunity", id: oppId, label: name };
  switch (a.type) {
    case "broker-pipeline-place":
      return c.make("pay.broker-placed", "pay", subject,
        `${c.who} placed ${name} with an insurer (demo).`);
    case "broker-pipeline-issue":
      return c.make("pay.broker-issued", "pay", subject,
        `${c.who} issued the policy number for ${name}.`);
    case "broker-pipeline-paid":
      return c.make("pay.broker-premium-paid", "pay", subject,
        `${c.who} recorded the premium as paid for ${name}; the ` +
        "certificate and invoice were made.");
  }
}
