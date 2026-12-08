import { fils } from "@payroll/engine";
import { addDays, diffDays } from "./dates";
import {
  HOME_PFX, HOME_SEEDS, homeDetails, homeInsurerById, quoteHome,
  seedTerm,
} from "./home-online";
import type {
  BrokerBook, ClientDocument, Payment, Policy, PremiumInvoice,
  RenewalRecord,
} from "./types";

/**
 * Existing home policies for existing clients (fictional), added AFTER
 * the data set is built and never inside it: the base book, its
 * invoices, expected commissions and insurer statements stay exactly
 * as they were (the pinned figures do not move). Each seed has a paid
 * invoice (numbered `INV-2026-Hnnnn`, a style the premium book's own
 * numbering ignores), its payment and a policy schedule. No seed
 * starts in the statement month, and none is a commission line.
 * Pure: the same book in, the same book out.
 */
const pad = (n: number): string => String(n).padStart(4, "0");

export function withHomeSeeds(book: BrokerBook): BrokerBook {
  const policies: Policy[] = [];
  const invoices: PremiumInvoice[] = [];
  const payments: Payment[] = [];
  const documents: ClientDocument[] = [];
  const renewals: RenewalRecord[] = [];
  HOME_SEEDS.forEach((spec, i) => {
    const insurer = homeInsurerById(spec.insurerId)!;
    const owner = book.clients.find((c) => c.id === spec.clientId)!;
    const q = quoteHome(spec.input, insurer);
    const { start, end } = seedTerm(book.today, spec);
    const left = diffDays(book.today, end);
    const no = `${HOME_PFX[spec.insurerId]}-${start.slice(0, 4)}-` +
      `${70001 + i}P`;
    const status: Policy["status"] = left <= 45 ? "renewal-due" : "live";
    policies.push({ id: spec.id, policyNo: no, clientId: spec.clientId,
      kind: "home", insurerId: spec.insurerId, planName: "Home",
      status, start, end,
      sumInsuredFils: fils(BigInt(spec.input.buildingFils +
        spec.input.contentsFils)),
      limits: homeDetails(spec.input, insurer, spec.address).excess
        .join("; "),
      premiumFils: fils(BigInt(q.netFils)),
      vatFils: fils(BigInt(q.vatFils)),
      totalFils: fils(BigInt(q.totalFils)), vehicleIds: [],
      coveredClientIds: [], memberIds: [], producer: owner.producer,
      handler: owner.handler, home: homeDetails(spec.input, insurer,
        spec.address), issuedOn: addDays(start, -2) });
    const invId = `inv-hm-s${i + 1}`;
    invoices.push({ id: invId, invoiceNo: `INV-2026-H${pad(i + 1)}`,
      clientId: spec.clientId, policyId: spec.id, kind: "premium",
      issuedOn: start, dueOn: addDays(start, 30),
      netFils: fils(BigInt(q.netFils)), vatFils: fils(BigInt(q.vatFils)),
      totalFils: fils(BigInt(q.totalFils)), status: "paid" });
    payments.push({ id: `pay-hm-s${i + 1}`, invoiceId: invId,
      clientId: spec.clientId, at: `${start}T10:00`,
      amountFils: fils(BigInt(q.totalFils)), method: "card" });
    documents.push({ id: `doc-hm-s${i + 1}`, clientId: spec.clientId,
      kind: "policy_schedule", title: `Policy schedule, ${no}`,
      fileName: `schedule-${no.toLowerCase()}.pdf`, policyId: spec.id,
      issuedOn: start, expiresOn: end, uploadedOn: start,
      uploadedBy: owner.handler, sample: true });
    if (status === "renewal-due") {
      renewals.push({ policyId: spec.id, state: left <= 15
        ? "reminder-15" : left <= 30 ? "reminder-30" : "reminder-45" });
    }
  });
  return { ...book, policies: [...book.policies, ...policies],
    invoices: [...book.invoices, ...invoices],
    payments: [...book.payments, ...payments],
    documents: [...book.documents, ...documents],
    renewals: [...book.renewals, ...renewals] };
}
