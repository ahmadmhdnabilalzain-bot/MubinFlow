import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerPropertyAction } from "./state";

/**
 * The trail lines for company property. Never an amount: the line names
 * the step and the company or the policy; who and when come from the
 * trail itself.
 */
export function brokerPropertyAudit(a: BrokerPropertyAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = (id: string, label: string) =>
    ({ kind: "broker-property", id, label });
  const make = (key: string, id: string, label: string, text: string) =>
    c.make(`people.broker-property-${key}`, "people",
      subject(id, label), text);
  switch (a.type) {
    case "bkp-request":
      return make("requested", a.request.company, "Property request",
        `${a.request.company} asked for a property quotation on the ` +
        "public page. A lead and a task to prepare it were made.");
    case "bkp-quote-put":
      return make(`quote-${a.step}`, a.q.id, "Property quotation",
        `${c.who} ${a.step === "create" || a.step === "save"
          ? "saved a draft of" : `${a.step === "issue" ? "issued"
            : a.step === "share" ? "shared with the company"
              : a.step === "revise" ? "revised" : "recorded a decline of"
        }`} property quotation ${a.q.id}.`);
    case "bkp-accept":
      return make("accepted", a.quoteId, "Property quotation",
        `${a.by} accepted an option of property quotation ${a.quoteId}.`);
    case "bkp-place":
      return make("placed", a.quoteId, "Property placement",
        `${c.who} placed property quotation ${a.quoteId} with the ` +
        "insurer (simulated).");
    case "bkp-confirm":
      return make("confirmed", a.id, "Property placement",
        `${c.who} recorded the insurer's cover note (simulated).`);
    case "bkp-issue":
      return make("issued", a.id, "Property policy",
        `${c.who} issued the property policy number.`);
    case "bkp-paid":
      return make("paid", a.id, "Property premium",
        `${c.who} recorded the premium as paid.`);
    case "bkp-endorse":
      return make("endorsed", a.endorsement.policyId, "Property change",
        `${a.endorsement.by} recorded a property change: ${
          a.endorsement.kind === "add-location" ? "add a location"
            : "change a sum insured"}.`);
    case "bkp-endorse-advance":
      return make("endorse-step", a.id, "Property change",
        `${c.who} moved a property change to "${a.to}".`);
    case "bkp-endorse-undo":
      return make("endorse-undone", a.id, "Property change",
        `${c.who} took back a property change.`);
    case "bkp-claim":
      return make("claim", a.claim.policyId, "Property claim",
        `${a.claim.reportedBy} started a ${a.claim.kind} claim on a ` +
        "property policy.");
    case "bkp-claim-advance":
      return make("claim-step", a.id, "Property claim",
        `${c.who} moved a property claim on one step.`);
  }
}
