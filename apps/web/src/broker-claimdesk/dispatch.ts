/* One-press dispatch: the claim notification to the insurer's claims
   desk (motor) or the health administrator's (medical), from a template,
   with the papers attached. SIMULATED: nothing is sent. */
import type {
  BrokerBook, BrokerClient, Claim, ClientDocument, ContactPoint, Insurer,
  Policy,
} from "./source";
import { PHOTO_ANGLES } from "../motorclaims";
import { dayWords } from "../broker-links/text";

export interface Attachment {
  id: string;
  label: string;
  /** on-file: a document in the client's store. intake: collected when
   * the claim was reported. missing: not in hand. */
  source: "on-file" | "intake" | "missing";
}

const docOf = (docs: readonly ClientDocument[], clientId: string,
  kind: ClientDocument["kind"]): ClientDocument | undefined =>
  docs.find((d) => d.clientId === clientId && d.kind === kind);

const att = (id: string, label: string, source: Attachment["source"])
  : Attachment => ({ id, label, source });

const MOTOR_DOCS: readonly (readonly [string, string, string])[] = [
  ["police-report", "police", "Police accident report (sample)"],
  ["driving-licence", "licence", "Driving licence copy"],
  ["registration-card", "registration", "Registration card copy"],
];

/** What goes with the notification, and what is still missing. Motor
 * papers come from the claim file (documents and photos taken); medical
 * ones from the claim and the client's store. */
export function attachmentsFor(c: Claim, docs: readonly ClientDocument[])
  : Attachment[] {
  if (c.kind === "motor") {
    const m = c.motor;
    const have = new Set((m?.documents ?? []).filter((d) => d.present)
      .map((d) => d.kind));
    const taken = new Set((m?.photos ?? []).map((p) => p.angle)).size;
    const total = PHOTO_ANGLES.length;
    return [...MOTOR_DOCS.map(([kind, id, label]) => att(id, label,
      have.has(kind as never) ? "intake" : "missing")),
    att("photos", taken >= total ? `Photos, ${total} guided shots`
      : `Photos, ${taken} of ${total} guided shots`,
    taken >= total ? "intake" : "missing")];
  }
  const eid = docOf(docs, c.clientId, "emirates_id");
  const eidItem = att("eid", eid === undefined ? "Emirates ID copy"
    : `Emirates ID copy (${eid.fileName})`, eid === undefined
    ? "missing" : "on-file");
  return c.kind === "pre_auth"
    ? [att("estimate", "Doctor's treatment estimate", "intake"), eidItem]
    : [att("form", "Reimbursement claim form", "intake"),
      att("invoices", "Medical invoices and receipts", "intake"), eidItem];
}

export const missingOf = (a: readonly Attachment[]): Attachment[] =>
  a.filter((x) => x.source === "missing");

export interface Notification {
  to: ContactPoint;
  /** Who is copied, for a medical claim (the insurer). */
  cc?: string;
  subject: string;
  body: string;
}

/** The desk the claim goes to: the insurer's, or the administrator's. */
export function recipientOf(book: Pick<BrokerBook, "tpas">, c: Claim,
  insurer: Insurer): { contact: ContactPoint; name: string } {
  const tpa = c.tpaId === undefined ? undefined
    : book.tpas.find((t) => t.id === c.tpaId);
  return tpa === undefined
    ? { contact: insurer.claimsContact, name: insurer.name }
    : { contact: tpa.contact, name: tpa.name };
}

const KIND_WORD: Record<Claim["kind"], string> = {
  motor: "motor claim", medical_reimbursement: "medical reimbursement",
  pre_auth: "pre-authorisation request" };

/** The template, filled for one claim. */
export function notificationFor(book: Pick<BrokerBook, "tpas">, c: Claim,
  p: Policy, client: BrokerClient, insurer: Insurer, broker: string,
  attachments: readonly Attachment[]): Notification {
  const to = recipientOf(book, c, insurer);
  const have = attachments.filter((a) => a.source !== "missing")
    .map((a) => `- ${a.label}`);
  const lack = missingOf(attachments).map((a) => `- ${a.label}`);
  const body = [
    `Dear ${to.name} claims team,`, "",
    `Please register this ${KIND_WORD[c.kind]} for our client.`, "",
    `Claim reference: ${c.claimNo}`, `Policy: ${p.policyNo}`,
    `Client: ${client.name}`, `Claimant: ${c.claimantName}`,
    `Date of incident: ${dayWords(c.incidentOn)}`,
    ...(c.motor === undefined ? [] : [
      `Police report no.: ${c.motor.police.reportNo}`,
      `Vehicle plate: ${c.motor.police.plate}`]),
    `Summary: ${c.summary}`, "",
    "Attached:", ...(have.length === 0 ? ["- nothing yet"] : have),
    ...(lack.length === 0 ? [] : ["", "Still to follow:", ...lack]), "",
    "Please quote the claim reference in every reply.", "",
    `Kind regards, ${broker}`].join("\n");
  return { to: to.contact, ...(c.tpaId === undefined ? {}
    : { cc: insurer.claimsContact.email }),
  subject: `Claim notification ${c.claimNo}: ${p.policyNo}`, body };
}
