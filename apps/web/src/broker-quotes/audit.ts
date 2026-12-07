import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BqAction, BqStep } from "./state";

/**
 * The audit line for a step on a quotation: who did what, to which
 * quotation. Never an amount or a client's details. An undo is its own
 * line (the trail is append only). Kinds are prefixed `broker-`.
 */
const STEP: Record<BqStep, [string, string]> = {
  create: ["created", "started quotation"],
  save: ["saved", "saved a draft of quotation"],
  issue: ["issued", "issued quotation"],
  share: ["shared", "shared quotation"],
  revise: ["revised", "started a new version of quotation"],
  accept: ["accepted", "recorded the client's choice on quotation"],
  decline: ["declined", "recorded that the client declined quotation"],
  expire: ["expired", "marked as expired quotation"] };

export function bqAudit(a: BqAction, c: AuditCtx): AuditAddition | null {
  if (a.type === "bq-undo") {
    return c.make("pay.broker-quote-undone", "pay",
      { kind: "broker-quote", id: a.id, label: `Quotation ${a.id}` },
      `${c.who} took back the last step on quotation ${a.id}.`);
  }
  if (a.type === "bq-template-add" || a.type === "bq-template-delete") {
    const id = a.type === "bq-template-add" ? a.t.id : a.id;
    return c.make(a.type === "bq-template-add"
      ? "pay.broker-template-saved" : "pay.broker-template-deleted", "pay",
    { kind: "broker-quote-template", id, label: "Quotation template" },
    `${c.who} ${a.type === "bq-template-add" ? "saved" : "deleted"} a ` +
      "quotation template.");
  }
  const [code, words] = STEP[a.step];
  return c.make(`pay.broker-quote-${code}`, "pay",
    { kind: "broker-quote", id: a.q.id, label: `Quotation ${a.q.id}` },
    `${c.who} ${words} ${a.q.id}, version ${a.q.version}.` +
      (a.detail === undefined ? "" : ` ${a.detail}`));
}
