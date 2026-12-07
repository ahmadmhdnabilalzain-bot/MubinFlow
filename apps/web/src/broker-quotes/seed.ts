import { fils } from "@payroll/engine";
import type {
  Acceptance, Quotation, QuoteOption, QuoteRisk, QuoteStatus,
} from "../quotebuilder";
import { motorRiskOf, medicalRiskOf, membersOf } from "./risk";
import type {
  BrokerBook, Channel, FactsQuote, Insurer, Opportunity,
} from "./source";

/**
 * The data set's quotations as builder quotations (read only; a quote
 * the producer changes is copied into the store). The data set keeps a
 * plain option list; the builder wants a risk, so the risk is taken
 * from the client's own records: their first vehicle, or their
 * household or census. A text message counts as a phone contact.
 */
const CHANNEL: Record<Channel, Acceptance["channel"]> = {
  call: "phone", sms: "phone", email: "email", whatsapp: "whatsapp" };

const STATUS: Record<FactsQuote["status"], QuoteStatus> = {
  draft: "draft", issued: "issued", shared: "shared", accepted: "accepted",
  declined: "declined", expired: "expired" };

function riskOf(book: BrokerBook, o: Opportunity | undefined,
  today: string): QuoteRisk {
  const c = book.clients.find((x) => x.id === o?.clientId);
  if (o?.line === "motor" || o === undefined) {
    const v = book.vehicles.find((x) => x.ownerId === c?.id) ??
      book.vehicles[0]!;
    return motorRiskOf(v, c, book, today);
  }
  const who = c ?? book.clients[0]!;
  return medicalRiskOf(who, membersOf(book, who, today));
}

const optionOf = (q: FactsQuote, i: number, line: "motor" | "medical",
  insurers: readonly Insurer[]): QuoteOption => {
  const o = q.options[i]!;
  return { id: `${q.id}-o${i + 1}`, line, insurerId: o.insurerId,
    insurerName: insurers.find((x) => x.id === o.insurerId)?.name ??
      o.insurerId, product: o.planName, premium: o.premiumFils,
    addOns: [], excess: fils(0n), terms: [o.terms],
    why: ["Quoted from the sample insurer panel when this quotation " +
      "was prepared (demo data). Open a new version to rate it again."] };
};

export function seedQuotation(book: BrokerBook, q: FactsQuote): Quotation {
  const opp = book.opportunities.find((o) => o.id === q.opportunityId);
  const line = opp?.line ?? "motor";
  const options = q.options.map((_, i) =>
    optionOf(q, i, line, book.insurers));
  const rec = q.options.findIndex((o) => o.recommended);
  const status = STATUS[q.status];
  const open = status !== "draft";
  const taken = q.acceptedInsurerId === undefined ? undefined
    : options.find((o) => o.insurerId === q.acceptedInsurerId);
  return { id: q.id, version: q.version,
    clientRef: opp?.clientId ?? `prospect:${opp?.prospectName ?? "?"}`,
    risk: riskOf(book, opp, book.today), options,
    recommendedId: options[rec < 0 ? 0 : rec]?.id ?? null,
    brokerFee: q.brokerFeeFils, validUntil: open ? q.validUntil : null,
    notes: "", terms: "", status, createdOn: q.createdOn,
    issuedOn: open ? (q.sharedAt?.slice(0, 10) ?? q.createdOn) : null,
    shares: q.sharedAt === undefined ? [] : [{ on: q.sharedAt.slice(0, 10),
      channel: CHANNEL[q.sharedVia ?? "email"] }],
    acceptance: status === "accepted" && taken !== undefined
      && q.acceptedAt !== undefined ? { optionId: taken.id,
        at: q.acceptedAt, channel: CHANNEL[q.acceptedVia ?? "email"] }
      : null,
    declined: status === "declined" ? { at: q.validUntil,
      reason: "Client declined (demo data)" } : null,
    history: [] };
}

/** Every quotation the data set holds, with the opportunity it is on. */
export function seedQuotations(book: BrokerBook): {
  quotes: Quotation[]; oppOf: Record<string, string> } {
  const oppOf: Record<string, string> = {};
  const quotes = book.quotes.map((q) => {
    oppOf[q.id] = q.opportunityId;
    return seedQuotation(book, q);
  });
  return { quotes, oppOf };
}
