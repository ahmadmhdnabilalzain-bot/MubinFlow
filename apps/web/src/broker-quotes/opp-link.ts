import { pipelineOf } from "../kernel/opp-port";
import type { BrokerBook } from "./source";

/**
 * The sales desk's opportunity a panel quotation is made for (broker
 * only). Read through the kernel's pipeline port and the slice's own
 * rows, so this folder never imports the sales module: the port gives
 * the name and stage of any opportunity, the slice's made rows give
 * the offer and the contact, and the data set gives a seeded one's
 * client. Pure: the same state gives the same answer.
 */
export interface OppLink {
  id: string;
  name: string;
  line: "motor" | "medical";
  /** A client of the book, when the opportunity is on one. */
  clientId: string | null;
  /** The person or firm to quote for when there is no book client. */
  prospect: string;
  stage: string;
  stageLabel: string;
}

/** The part of the demo state read here. */
export interface OppHost {
  crm?: {
    opps: readonly { id: string; offerType: string;
      companyId: string | null; contactId: string | null }[];
    contacts: readonly { id: string; name: string }[];
    companies: readonly { id: string; name: string }[];
  } | undefined;
}

const COMP = "b-comp-";

export function oppLinkOf(s: OppHost, id: string | null,
  book: BrokerBook): OppLink | null {
  if (id === null) return null;
  const { rows, stages } = pipelineOf(s);
  const row = rows.find((o) => o.id === id);
  if (row === undefined) return null;
  const made = s.crm?.opps.find((o) => o.id === id);
  const seeded = book.opportunities.find((o) => `b-${o.id}` === id);
  const line = made !== undefined
    ? (made.offerType.startsWith("motor") ? "motor" : "medical")
    : seeded?.line ?? "motor";
  const viaCompany = made?.companyId?.startsWith(COMP) === true
    ? made.companyId.slice(COMP.length) : null;
  const fromBook = seeded?.clientId ?? viaCompany;
  const clientId = fromBook !== null &&
    book.clients.some((c) => c.id === fromBook) ? fromBook : null;
  const contact = s.crm?.contacts.find((c) => c.id === made?.contactId);
  const company = s.crm?.companies.find((c) => c.id === made?.companyId);
  const prospect = seeded?.prospectName ?? contact?.name ??
    company?.name ?? row.name;
  const st = stages.find((x) => x.id === row.stage);
  return { id, name: row.name, line, clientId, prospect, stage: row.stage,
    stageLabel: st?.label.en ?? row.stage.replace(/-/g, " ") };
}
