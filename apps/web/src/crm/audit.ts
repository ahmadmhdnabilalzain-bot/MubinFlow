import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type {
  CrmAction, FunnelLeadAction, FunnelPaidAction, HealthLeadAction,
  HealthSaleAction, IssueAction,
} from "./actions";
import { acceptedOppId } from "./issue-accept";
import { isIssue } from "./issue-state";
import { resolveTemplate } from "./templates";
import {
  activityOf, companyOf, contactOf, leadOf, oppOf, quoteOf, renewalOf,
  world,
} from "./world";

/**
 * The audit line for every CRM step: who did what to which lead,
 * opportunity, quotation or renewal. Never an amount, a phone number or
 * an e-mail address: it names the record. Called with the state from
 * before the action, so a step on something that exists reads its name
 * from the state, and a new one from the action. The trail is append
 * only: nothing here is undone.
 */
type Subject = AuditAddition["subject"];

export function crmAudit(a: CrmAction, c: AuditCtx): AuditAddition | null {
  const w = world(c.s.crm);
  if (isIssue(a)) return issueAudit(a, c);
  const tpl = resolveTemplate(c.s.crm);
  const { make, who } = c;
  const sub = (kind: string, id: string, label: string): Subject =>
    ({ kind, id, label });
  const lead = (id: string): Subject => sub("crm-lead", id,
    leadOf(w, id)?.name ?? "A lead");
  const opp = (id: string): Subject => sub("crm-opportunity", id,
    oppOf(w, id)?.name ?? "An opportunity");
  const quote = (id: string): Subject => sub("crm-quote", id,
    `Quotation ${quoteOf(w, id)?.ref ?? ""}`.trim());
  const renewal = (id: string): Subject => {
    const r = renewalOf(w, id);
    return sub("crm-renewal", id, `Renewal of ${oppOf(w, r?.oppId ?? "")
      ?.name ?? "an opportunity"}`);
  };
  const ref = (id: string): string => quoteOf(w, id)?.ref ?? "";
  const stage = (id: string): string =>
    tpl.stages.find((x) => x.id === id)?.label.en ?? id;
  const record = (kind: string, id: string): Subject => {
    switch (kind) {
      case "lead": return lead(id);
      case "opportunity": return opp(id);
      case "quote": return quote(id);
      case "renewal": return renewal(id);
      case "company": return sub("crm-company", id,
        companyOf(w, id)?.name ?? "A company");
      default: return sub("crm-contact", id,
        contactOf(w, id)?.name ?? "A contact");
    }
  };
  const tplSub = sub("crm-template", "crm-template", "CRM template");
  switch (a.type) {
    case "crm-template-set": return make("crm.template-set", "setup",
      tplSub, `${who} chose the CRM template ${a.id}. Existing records ` +
      "keep their stage names.");
    case "crm-template-edit": return make("crm.template-edited", "setup",
      tplSub, `${who} ${a.edits === null ? "cleared the edits to" :
        "edited"} the CRM template.`);
    case "crm-template-add": return make("crm.template-added", "setup",
      tplSub, `${who} added the CRM template ${a.template.id}.`);
    case "crm-company-save": return make(a.company.id === ""
      ? "crm.company-added" : "crm.company-edited", "pay",
    a.company.id === "" ? sub("crm-company", "new", a.company.name)
      : record("company", a.company.id),
    `${who} ${a.company.id === "" ? "added" : "changed"} the company ` +
      `${a.company.name}.`);
    case "crm-contact-save": return make(a.contact.id === ""
      ? "crm.contact-added" : "crm.contact-edited", "pay",
    a.contact.id === "" ? sub("crm-contact", "new", a.contact.name)
      : record("contact", a.contact.id),
    `${who} ${a.contact.id === "" ? "added" : "changed"} the contact ` +
      `${a.contact.name}.`);
    case "crm-lead-save": return make(a.lead.id === ""
      ? "crm.lead-added" : "crm.lead-edited", "pay",
    a.lead.id === "" ? sub("crm-lead", "new", a.lead.name)
      : lead(a.lead.id),
    `${who} ${a.lead.id === "" ? "added" : "changed"} the lead ` +
      `${a.lead.name}.`);
    case "crm-lead-state": return make("crm.lead-state", "pay",
      lead(a.id), `${who} set the lead ${leadOf(w, a.id)?.name ?? ""} ` +
      `to ${a.state}.`);
    case "crm-lead-convert": return make("crm.lead-converted", "pay",
      lead(a.id), `${who} converted the lead ${leadOf(w, a.id)?.name ??
        ""} into a company, a contact and an opportunity.`);
    case "crm-opp-save": return make(a.opp.id === ""
      ? "crm.opp-added" : "crm.opp-edited", "pay",
    a.opp.id === "" ? sub("crm-opportunity", "new", a.opp.name)
      : opp(a.opp.id),
    `${who} ${a.opp.id === "" ? "added" : "changed"} the opportunity ` +
      `${a.opp.name}.`);
    case "crm-opp-move": return make("crm.opp-moved", "pay", opp(a.id),
      `${who} moved ${oppOf(w, a.id)?.name ?? "an opportunity"} to ` +
      `${stage(a.stage)}.`);
    case "crm-activity-add": return make("crm.activity-added", "pay",
      record(a.activity.recordKind, a.activity.recordId),
      `${who} added a ${a.activity.kind} to a record: ` +
      `${a.activity.subject}.`);
    case "crm-activity-done": return make("crm.activity-done", "pay",
      sub("crm-activity", a.id, activityOf(w, a.id)?.subject ??
        "An activity"), `${who} marked an activity as done.`);
    case "crm-activity-reopen": return make("crm.activity-reopened",
      "pay", sub("crm-activity", a.id, activityOf(w, a.id)?.subject ??
        "An activity"), `${who} reopened an activity.`);
    case "crm-attach": return make("crm.attached", "pay",
      record(a.recordKind, a.recordId),
      `${who} attached a file named ${a.name} to a record.`);
    case "crm-detach": return make("crm.detached", "pay",
      sub("crm-attachment", a.id, "An attachment"),
      `${who} removed an attachment from a record.`);
    case "crm-note": return make("crm.note-added", "pay",
      record(a.recordKind, a.recordId),
      `${who} added a note to a record.`);
    case "crm-quote-save": return make(a.quote.id === ""
      ? "crm.quote-drafted" : "crm.quote-edited", "pay",
    a.quote.id === "" ? sub("crm-quote", "new", "A quotation")
      : quote(a.quote.id),
    `${who} ${a.quote.id === "" ? "started" : "changed"} a draft ` +
      `quotation. It is not sent.`);
    case "crm-quote-submit": return make("crm.quote-submitted", "pay",
      quote(a.id), `${who} sent quotation ${ref(a.id)} for sign-off.`);
    case "crm-quote-decide": return make(a.verdict === "sign-off"
      ? "crm.quote-signed-off" : "crm.quote-declined", "pay", quote(a.id),
    `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} ` +
      `quotation ${ref(a.id)}.`);
    case "crm-quote-takeback": return make("crm.quote-taken-back", "pay",
      quote(a.id), `${who} took back quotation ${ref(a.id)}.`);
    case "crm-quote-send": return make("crm.quote-sent", "pay",
      quote(a.id), `${who} marked quotation ${ref(a.id)} as sent. ` +
      "Nothing was sent by the app.");
    case "crm-quote-answer": return make("crm.quote-answered", "pay",
      quote(a.id), `${who} recorded that quotation ${ref(a.id)} was ` +
      `${a.verdict}.`);
    case "crm-quote-revise": return make("crm.quote-revised", "pay",
      quote(a.id), `${who} started a new version of quotation ` +
      `${ref(a.id)}.`);
    case "crm-quote-convert": return make("crm.quote-converted", "pay",
      quote(a.id), `${who} converted quotation ${ref(a.id)} into a ` +
      "customer and a draft sales invoice. Nothing is issued.");
    case "crm-nudge-send": return make("crm.nudge-logged", "pay",
      quote(a.quoteId), `${who} logged a follow-up on quotation ` +
      `${ref(a.quoteId)} over the Demo channel. Nothing was sent.`);
    case "crm-renewal-start": return make("crm.renewal-started", "pay",
      renewal(a.id), `${who} started a renewal opportunity.`);
    case "crm-renewal-close": return make("crm.renewal-closed", "pay",
      renewal(a.id), `${who} closed a renewal as ${a.verdict}.`);
  }
}

/** Binding and issue: who placed, issued or recorded the premium for
 * which opportunity. Never an amount. */
/** The two steps of the public quote journey: the visitor became a
 * lead; the visitor paid. Names the record, never a contact detail. */
function funnelAudit(a: FunnelLeadAction | FunnelPaidAction, c: AuditCtx):
  AuditAddition {
  const lead = a.type === "broker-funnel-lead";
  const id = lead ? `b-lead-fn-${a.key}` : `b-opp-fn-${a.key}`;
  const subject = { kind: lead ? "crm-lead" : "crm-opportunity", id,
    label: `${a.name}: online motor quote` };
  return lead
    ? c.make("crm.broker-online-lead", "pay", subject,
      `${a.name} became a lead from an online quote (source: Online ` +
      "quote).")
    : c.make("crm.broker-online-issued", "pay", subject,
      `${a.name} paid online: the policy was issued and the documents ` +
      "check was put on the handler (demo).");
}

function healthAudit(a: HealthLeadAction | HealthSaleAction, c: AuditCtx)
  : AuditAddition {
  const lead = a.type === "broker-health-lead";
  const word = a.offerType === "home" ? "home" : "health";
  const subject = { kind: lead ? "crm-lead" : "crm-opportunity",
    id: lead ? a.key : a.saleId, label: `${a.name}: online ${word} quote` };
  return lead
    ? c.make("crm.broker-online-lead", "pay", subject,
      `${a.name} became a lead from an online ${word} quote (source: ` +
      "Online quote).")
    : c.make("crm.broker-online-issued", "pay", subject,
      `${a.name} bought ${word} cover online (Demo: nothing was ` +
      "charged).");
}

function issueAudit(a: IssueAction, c: AuditCtx): AuditAddition | null {
  if (a.type === "broker-health-lead" || a.type === "broker-health-sale") {
    return healthAudit(a, c);
  }
  if (a.type === "broker-funnel-lead" || a.type === "broker-funnel-paid") {
    return funnelAudit(a, c);
  }
  const w = world(c.s.crm);
  if (a.type === "broker-desk-follow-up") {
    return c.make("crm.broker-follow-up", "pay", { kind: "crm-contact",
      id: `b-cont-${a.clientId}`, label: a.clientName },
    `${c.who} added a follow-up for ${a.clientName}: ${a.subject}`);
  }
  if (a.type === "broker-desk-link") {
    const n = w.opps.find((o) => o.id === a.oppId)?.name ??
      "An opportunity";
    return c.make("crm.broker-quotation-linked", "pay", { kind:
      "crm-opportunity", id: a.oppId, label: n },
    `${c.who} linked ${a.quoteId} to ${n}.`);
  }
  const direct = a.type === "crm-broker-place" ||
    a.type === "broker-desk-accept" || a.type === "broker-desk-unaccept";
  const plc = direct ? undefined
    : (c.s.crm.placements ?? []).find((x) => x.id === a.id);
  const oppId = a.type === "crm-broker-place" ? a.oppId
    : a.type === "broker-desk-accept" || a.type === "broker-desk-unaccept"
      ? acceptedOppId(a) : plc?.oppId ?? "";
  const name = w.opps.find((o) => o.id === oppId)?.name ??
    (a.type === "broker-desk-accept" ? `${a.clientName}: ${a.offerLabel}`
      : "An opportunity");
  const subject = { kind: "crm-opportunity", id: oppId, label: name };
  switch (a.type) {
    case "crm-broker-place":
      return c.make("crm.broker-placed", "pay", subject,
        `${c.who} placed ${name} with an insurer (demo).`);
    case "broker-desk-accept":
      return c.make("crm.broker-accepted", "pay", subject,
        `${c.who} moved ${name} to binding: the client accepted ` +
        `${a.quoteId} (demo).`);
    case "broker-desk-unaccept":
      return c.make("crm.broker-accept-undone", "pay", subject,
        `${c.who} took ${a.quoteId} off the bind and issue list.`);
    case "crm-broker-confirm":
      return c.make("crm.broker-confirmed", "pay", subject,
        `${c.who} recorded the insurer's cover note for ${name} (demo).`);
    case "crm-broker-issue":
      return c.make("crm.broker-issued", "pay", subject,
        `${c.who} issued the policy number for ${name}.`);
    case "crm-broker-paid":
      return c.make("crm.broker-premium-paid", "pay", subject,
        `${c.who} recorded the premium as paid for ${name}; the ` +
        "certificate and invoice were made.");
  }
}
