import { fils } from "@payroll/engine";
import type {
  OnlineSale, NationalityGroup, Relation, VisaEmirate,
} from "./model";
import {
  ONLINE_PLANS, type BrokerBook, type Emirate,
} from "./source";
import {
  medicalInvoiceNos, type IssuedPlacement,
} from "../../broker-premiums/issued";
import type { BrokerClientRow, HouseholdRow, PolicyRow } from "./book-rows";

/**
 * The broker book with the online purchases added: each buyer becomes
 * a client with a household, a policy, a paid premium invoice with its
 * payment, a policy schedule and a welcome message, so the client app
 * and Client 360 show them like any client. Pure; with no sale it
 * returns the book itself, so every reader stays exactly as it was.
 * Nothing already in the book is changed.
 */
const EMIRATE: Record<VisaEmirate, Emirate> = { dubai: "Dubai",
  "abu-dhabi": "Abu Dhabi", northern: "Sharjah" };

const NATIONALITY: Record<NationalityGroup, string> = {
  uae: "United Arab Emirates", gcc: "Another GCC country",
  arab: "Another Arab country", "south-asian": "South Asia",
  "east-asian": "East and South-East Asia", african: "Africa",
  european: "Europe", american: "The Americas", other: "Another country" };

const RELATION: Record<Relation, "head" | "spouse" | "child" | "parent"> = {
  self: "head", spouse: "spouse", child: "child", parent: "parent" };

/** The policy number each sale carries, by sale id (from the desk). */
export type PolicyNos = Readonly<Record<string, string | null>>;

export function withOnlineSales(book: BrokerBook,
  sales: readonly OnlineSale[], policyNos: PolicyNos = {},
  opts: { money: boolean; invoiceNos?: PolicyNos } = { money: true }):
  BrokerBook {
  if (sales.length === 0) return book;
  const clients: BrokerClientRow[] = [];
  const households: HouseholdRow[] = [];
  const policies: PolicyRow[] = [];
  const invoices: BrokerBook["invoices"][number][] = [];
  const payments: BrokerBook["payments"][number][] = [];
  const documents: BrokerBook["documents"][number][] = [];
  const messages: BrokerBook["messages"][number][] = [];
  for (const x of sales) {
    const head = x.members.find((m) => m.relation === "self")!;
    const no = policyNos[x.id] ?? null;
    const issued = !x.review && no !== null;
    for (const m of x.members) {
      clients.push({ id: m.id, kind: "individual", name: m.name,
        segment: m.id === head.id ? "household_head" : "household_member",
        householdId: x.householdId, relation: RELATION[m.relation],
        ...(m.id === head.id ? {} : { dependantOfId: head.id }),
        dob: m.dob, nationality: NATIONALITY[x.nationality],
        phone: x.contact.phone, email: x.contact.email,
        emirate: EMIRATE[x.emirate], visaEmirate: EMIRATE[x.emirate],
        preferredChannel: "email", leadSource: "website",
        clientSince: x.boughtOn, producer: "PR-01", handler: "AH-01" });
    }
    const of = (r: Relation): string[] => x.members
      .filter((m) => m.relation === r).map((m) => m.id);
    households.push({ id: x.householdId, name: `${head.name} household`,
      headId: head.id, ...(of("spouse")[0] === undefined ? {}
        : { spouseId: of("spouse")[0]! }),
      childIds: of("child"), beneficiaryIds: of("parent") });
    const plan = ONLINE_PLANS.find((p) => p.id === x.planId);
    const polId = `pol-ol-${x.id.slice(-4)}`;
    policies.push({ id: polId, policyNo: no ?? "Not issued yet",
      clientId: head.id, kind: x.members.length > 1 ? "medical_family"
        : "medical_individual", insurerId: x.insurerId,
      planName: x.planName, medicalPlanId: x.planId,
      status: issued ? "live" : "placing", start: x.start, end: x.end,
      sumInsuredFils: plan?.annualLimitFils ?? fils(0n),
      limits: "Bought online", premiumFils: fils(BigInt(x.netFils)),
      vatFils: fils(BigInt(x.vatFils)),
      totalFils: fils(BigInt(x.totalFils)), vehicleIds: [],
      coveredClientIds: x.members.map((m) => m.id), memberIds: [],
      producer: "PR-01", handler: "AH-01", issuedOn: x.boughtOn });
    if (opts.money) {
      const invId = `inv-ol-${x.id.slice(-4)}`;
      invoices.push({ id: invId, invoiceNo: opts.invoiceNos?.[x.id] ??
          `INV-ON-${x.id.slice(-4)}`,
        clientId: head.id, policyId: polId, kind: "premium",
        issuedOn: x.boughtOn, dueOn: x.boughtOn,
        netFils: fils(BigInt(x.netFils)), vatFils: fils(BigInt(x.vatFils)),
        totalFils: fils(BigInt(x.totalFils)), status: "paid" });
      payments.push({ id: x.receiptNo, invoiceId: invId,
        clientId: head.id, at: `${x.boughtOn}T10:00`,
        amountFils: fils(BigInt(x.totalFils)), method: "card" });
    }
    if (issued) {
      documents.push({ id: `doc-ol-${x.id.slice(-4)}`, clientId: head.id,
        kind: "policy_schedule", title: `Policy schedule, ${no}`,
        fileName: `schedule-${no}.pdf`, policyId: polId,
        issuedOn: x.boughtOn, expiresOn: x.end, uploadedOn: x.boughtOn,
        uploadedBy: "AH-01", sample: true });
    }
    messages.push({ id: `msg-ol-${x.id.slice(-4)}`, clientId: head.id,
      channel: "email", direction: "out", at: `${x.boughtOn}T10:05`,
      staff: "AH-01", subject: issued ? "Your health policy is issued"
        : "Your policy is with the insurer for review",
      body: issued ? `Thank you. Your policy ${no} is issued. Demo: ` +
        "nothing was charged and no message was sent."
        : "Thank you. The insurer looks at your health answers first, so " +
          "your policy is not issued yet. We will tell you when it " +
          "replies. Demo: no message was sent." });
  }
  return { ...book, clients: [...book.clients, ...clients],
    households: [...book.households, ...households],
    policies: [...book.policies, ...policies],
    invoices: [...book.invoices, ...invoices],
    payments: [...book.payments, ...payments],
    documents: [...book.documents, ...documents],
    messages: [...book.messages, ...messages],
    rating: { ...book.rating, medical: [...book.rating.medical,
      ...ONLINE_PLANS.filter((p) => !book.rating.medical.some((m) =>
        m.id === p.id))] } };
}

/** The id of a client made by an online purchase. */
export const isOnlineClientId = (id: string): boolean =>
  /^cli-ol-\d{4}$/.test(id);

/** Each sale's policy number, from its placement on the desk. */
export function policyNosOf(sales: readonly OnlineSale[],
  placements: readonly { id: string; policyNo: string | null }[] | undefined)
  : PolicyNos {
  const out: Record<string, string | null> = {};
  for (const x of sales) {
    out[x.id] = placements?.find((p) => p.id === x.placementId)?.policyNo
      ?? null;
  }
  return out;
}

/** Each sale's invoice number, from the premium book's own numbering
 * (broker-premiums issued.ts), so every screen shows the same one. */
export function invoiceNosOf(sales: readonly OnlineSale[],
  placements: readonly IssuedPlacement[] | undefined, base: number):
  PolicyNos {
  const nos = medicalInvoiceNos(placements, base);
  const out: Record<string, string | null> = {};
  for (const x of sales) {
    out[x.id] = nos.get(x.placementId ?? "") ?? null;
  }
  return out;
}
