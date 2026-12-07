import type { BrokerBook } from "../broker-clients/source";
import { acceptedOppId } from "../crm/issue-accept";

/**
 * The opportunity a quotation is on, in the words a producer reads
 * (the client or prospect, the line and the stage), and where it
 * leads. Pure: the book and the accepted desk rows are passed in.
 * A quotation for a new prospect has no data-set opportunity; once the
 * client accepts it, the desk makes one at Bind and issue
 * (`acceptedOppId`), and that is the one named here.
 */
export interface OppLine {
  /** "Rania Demo, motor, quote comparison". */
  text: string;
  /** The record's page, or null while there is nothing to open. */
  kind: "data-set" | "desk" | "none";
  /** The id to open (a data-set opportunity id, or a desk row's). */
  id: string | null;
}

export const STAGE_WORD: Readonly<Record<string, string>> = {
  lead_intake: "lead intake", risk_assessment: "risk assessment",
  insurer_submission: "insurer submission",
  quote_comparison: "quote comparison", binding: "bind and issue",
  issued: "issued" };

/** A CRM stage id (lead-intake) as words; unknown ids read as written. */
const stageWords = (stage: string): string =>
  STAGE_WORD[stage.replace(/-/g, "_")] ?? stage.replace(/[-_]/g, " ");

export interface DeskOpp { id: string; name: string; stage: string }

export function oppLine(p: {
  book: BrokerBook; oppId: string | null; quoteId: string;
  /** Opportunities the desk holds (state.crm.opps). */
  desk: readonly DeskOpp[];
}): OppLine {
  if (p.oppId !== null) {
    const o = p.book.opportunities.find((x) => x.id === p.oppId);
    if (o === undefined) return { text: p.oppId, kind: "none", id: null };
    const who = o.clientId === undefined ? o.prospectName
      : p.book.clients.find((c) => c.id === o.clientId)?.name
        ?? o.prospectName;
    return { text: `${who}, ${o.line}, ${stageWords(o.stage)}`,
      kind: "data-set", id: o.id };
  }
  const made = p.desk.find((x) =>
    x.id === acceptedOppId({ oppId: null, quoteId: p.quoteId }));
  return made === undefined ? { text: "", kind: "none", id: null }
    : { text: `${made.name}, ${stageWords(made.stage)}`, kind: "desk",
      id: made.id };
}
