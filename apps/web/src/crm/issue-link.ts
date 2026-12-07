import type { CrmAction, FollowUpAction, LinkAction } from "./actions";
import { SLOT_EMP } from "./broker-seed";
import type { CrmHost } from "./state";
import { event, mk, put } from "./state-util";
import { resolveTemplate } from "./templates";
import { world } from "./world";
import type { StaffSlot } from "../demo/data/adapter";

/**
 * Two small steps of the broker's sales desk (broker company only; the
 * bank's CRM never takes them). Both are idempotent: the same step
 * twice leaves one record, so a replay or a second click changes
 * nothing.
 *
 * - link: a panel quotation made for an opportunity is attached to it
 *   (kind "panel-quotation"). The template asks for one before the
 *   opportunity enters "Quote comparison".
 * - follow-up: a task for a client's handler, from a cross-sell
 *   suggestion. It sits on the client's contact, made here when the
 *   client has none on the desk yet.
 */
type Reduce = <S extends CrmHost>(s: S, a: CrmAction) => S;

export const PANEL_KIND = "panel-quotation";
const nameOf = (quoteId: string): string => `Quotation ${quoteId}.pdf`;

export function linkQuotation<S extends CrmHost>(s: S, a: LinkAction,
  reduce: Reduce): S {
  const w = world(s.crm);
  if (!w.opps.some((o) => o.id === a.oppId)) return s;
  const name = nameOf(a.quoteId);
  if (w.attachments.some((x) => x.recordKind === "opportunity" &&
    x.recordId === a.oppId && x.kind === PANEL_KIND && x.name === name)) {
    return s;
  }
  return reduce(s, { type: "crm-attach", recordKind: "opportunity",
    recordId: a.oppId, kind: PANEL_KIND, name, by: a.by, on: a.on });
}

export function followUpOnDesk<S extends CrmHost>(s: S,
  a: FollowUpAction): S {
  const owner = SLOT_EMP[a.handler as StaffSlot];
  const type = resolveTemplate(s.crm).activityTypes
    .find((x) => x.id === "follow-up");
  const subject = a.subject.trim().slice(0, 160);
  if (owner === undefined || type === undefined || subject === "" ||
    a.clientId === "") return s;
  const w = world(s.crm);
  const contactId = `b-cont-${a.clientId}`;
  const known = w.contacts.some((c) => c.id === contactId);
  if (w.activities.some((x) => x.recordKind === "contact" &&
    x.recordId === contactId && x.subject === subject &&
    x.doneOn === null)) return s;
  const d = { ...s.crm, next: { ...s.crm.next } };
  if (!known) {
    d.contacts = put(d.contacts, { id: contactId, name: a.clientName,
      title: "Client", companyId: null, email: a.email, phone: a.phone,
      owner, on: a.on });
    event(d, "contact", contactId, a.by, a.on, "created", a.clientName);
  }
  const id = mk(d, "activity");
  d.activities = put(d.activities, { id, type: type.id, kind: type.kind,
    subject, note: "", recordKind: "contact", recordId: contactId, owner,
    due: a.due, doneOn: null, doneBy: null, by: a.by, on: a.on,
    origin: "hand" });
  event(d, "contact", contactId, a.by, a.on, "activity", subject);
  return { ...s, crm: d };
}
