/* One-press dispatch: the claim notification to the insurer's claims
   desk (motor) or the health administrator's (medical), from a template,
   with the papers attached. SIMULATED: nothing is sent. */
import type {
  BrokerBook, BrokerClient, Claim, ClientDocument, ContactPoint, Insurer,
  Policy,
} from "@payroll/demo-data/broker/types";
import { PHOTO_ANGLES } from "../motorclaims";

export interface Attachment {
  id: string;
  label: string;
  /** on-file: a document in the client's store. intake: collected when
   * the claim was reported. missing: not in hand. */
  source: "on-file" | "intake" | "missing";
}

const INTAKE_DONE = (c: Claim): boolean => c.status !== "reported";

const docOf = (docs: readonly ClientDocument[], clientId: string,
  kind: ClientDocument["kind"], vehicleIds?: readonly string[])
  : ClientDocument | undefined => docs.find((d) => d.clientId === clientId
  && d.kind === kind && (vehicleIds === undefined || d.vehicleId === undefined
    || vehicleIds.includes(d.vehicleId)));

const att = (id: string, label: string, source: Attachment["source"])
  : Attachment => ({ id, label, source });

/** What goes with the notification, and what is still missing. */
export function attachmentsFor(c: Claim, p: Policy,
  docs: readonly ClientDocument[]): Attachment[] {
  const intake = INTAKE_DONE(c) ? "intake" : "missing";
  const onFile = (kind: ClientDocument["kind"], id: string, label: string,
    v?: readonly string[]): Attachment => {
    const d = docOf(docs, c.clientId, kind, v);
    return att(id, d === undefined ? label : `${label} (${d.fileName})`,
      d === undefined ? "missing" : "on-file");
  };
  if (c.kind === "motor") {
    return [
      att("police", "Police accident report (sample)", intake),
      onFile("licence", "licence", "Driving licence copy"),
      onFile("registration_card", "registration", "Registration card copy",
        p.vehicleIds),
      att("photos", `Photos, ${PHOTO_ANGLES.length} guided shots`, intake),
    ];
  }
  if (c.kind === "pre_auth") {
    return [
      att("estimate", "Doctor's treatment estimate", intake),
      onFile("emirates_id", "eid", "Emirates ID copy"),
    ];
  }
  return [
    att("form", "Reimbursement claim form", intake),
    att("invoices", "Medical invoices and receipts", intake),
    onFile("emirates_id", "eid", "Emirates ID copy"),
  ];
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
    `Date of incident: ${c.incidentOn}`, `Summary: ${c.summary}`, "",
    "Attached:", ...(have.length === 0 ? ["- nothing yet"] : have),
    ...(lack.length === 0 ? [] : ["", "Still to follow:", ...lack]), "",
    "Please quote the claim reference in every reply.", "",
    `Kind regards, ${broker}`].join("\n");
  return { to: to.contact, ...(c.tpaId === undefined ? {}
    : { cc: insurer.claimsContact.email }),
  subject: `Claim notification ${c.claimNo}: ${p.policyNo}`, body };
}
