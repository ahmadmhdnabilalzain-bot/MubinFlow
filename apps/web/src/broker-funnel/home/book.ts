import { fils } from "@payroll/engine";
import type { BrokerBook } from "./source";
import type { HomeSale } from "./model";
import {
  medicalInvoiceNos, type IssuedPlacement,
} from "../../broker-premiums/issued";

/**
 * The broker book with the online home purchases added: each buyer
 * becomes a client with a home policy, a paid premium invoice with its
 * payment, a policy schedule and a welcome message, so the client app
 * and Client 360 show them like any client. Pure; with no sale it
 * returns the book itself, so every reader stays exactly as it was.
 * Nothing already in the book is changed.
 */
type Emirate = BrokerBook["clients"][number]["emirate"];
const EMIRATE: Record<string, Emirate> = { dubai: "Dubai",
  "abu-dhabi": "Abu Dhabi", sharjah: "Sharjah" };

/** The policy number each sale carries, by sale id (from the desk). */
export type PolicyNos = Readonly<Record<string, string | null>>;

type Client = BrokerBook["clients"][number];
type Policy = BrokerBook["policies"][number];

export function withHomeSales(book: BrokerBook,
  sales: readonly HomeSale[], policyNos: PolicyNos = {},
  opts: { money: boolean; invoiceNos?: PolicyNos } = { money: true }):
  BrokerBook {
  if (sales.length === 0) return book;
  const clients: Client[] = [];
  const policies: Policy[] = [];
  const invoices: BrokerBook["invoices"][number][] = [];
  const payments: BrokerBook["payments"][number][] = [];
  const documents: BrokerBook["documents"][number][] = [];
  const messages: BrokerBook["messages"][number][] = [];
  for (const x of sales) {
    const no = policyNos[x.id] ?? null;
    const issued = no !== null;
    const tail = x.id.slice(-4);
    clients.push({ id: x.clientId, kind: "individual", name:
      x.contact.name, segment: "individual", phone: x.contact.phone,
    email: x.contact.email, emirate: EMIRATE[x.input.emirate] ?? "Dubai",
    preferredChannel: "email", leadSource: "website",
    clientSince: x.boughtOn, producer: "PR-01", handler: "AH-01" });
    const polId = `pol-hm-${tail}`;
    policies.push({ id: polId, policyNo: no ?? "Not issued yet",
      clientId: x.clientId, kind: "home", insurerId: x.insurerId,
      planName: "Home", status: issued ? "live" : "placing",
      start: x.start, end: x.end,
      sumInsuredFils: fils(BigInt(x.input.buildingFils +
        x.input.contentsFils)),
      limits: x.details.excess.join("; "),
      premiumFils: fils(BigInt(x.netFils)),
      vatFils: fils(BigInt(x.vatFils)),
      totalFils: fils(BigInt(x.totalFils)), vehicleIds: [],
      coveredClientIds: [], memberIds: [], producer: "PR-01",
      handler: "AH-01", home: x.details, issuedOn: x.boughtOn });
    if (opts.money) {
      const invId = `inv-hm-${tail}`;
      invoices.push({ id: invId, invoiceNo: opts.invoiceNos?.[x.id] ??
          `INV-HM-${tail}`,
        clientId: x.clientId, policyId: polId, kind: "premium",
        issuedOn: x.boughtOn, dueOn: x.boughtOn,
        netFils: fils(BigInt(x.netFils)), vatFils: fils(BigInt(x.vatFils)),
        totalFils: fils(BigInt(x.totalFils)), status: "paid" });
      payments.push({ id: x.receiptNo, invoiceId: invId,
        clientId: x.clientId, at: `${x.boughtOn}T10:00`,
        amountFils: fils(BigInt(x.totalFils)), method: "card" });
    }
    if (issued) {
      documents.push({ id: `doc-hm-${tail}`, clientId: x.clientId,
        kind: "policy_schedule", title: `Policy schedule, ${no}`,
        fileName: `schedule-${no}.pdf`, policyId: polId,
        issuedOn: x.boughtOn, expiresOn: x.end, uploadedOn: x.boughtOn,
        uploadedBy: "AH-01", sample: true });
    }
    messages.push({ id: `msg-hm-${tail}`, clientId: x.clientId,
      channel: "email", direction: "out", at: `${x.boughtOn}T10:05`,
      staff: "AH-01", subject: "Your home policy is issued",
      body: `Thank you. Your home policy ${no ?? ""} is issued. Demo: ` +
        "nothing was charged and no message was sent." });
  }
  return { ...book, clients: [...book.clients, ...clients],
    policies: [...book.policies, ...policies],
    invoices: [...book.invoices, ...invoices],
    payments: [...book.payments, ...payments],
    documents: [...book.documents, ...documents],
    messages: [...book.messages, ...messages] };
}

/** Each sale's policy number, from its placement on the desk. */
export function policyNosOf(sales: readonly HomeSale[],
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
export function invoiceNosOf(sales: readonly HomeSale[],
  placements: readonly IssuedPlacement[] | undefined, base: number)
  : PolicyNos {
  const nos = medicalInvoiceNos(placements, base);
  const out: Record<string, string | null> = {};
  for (const x of sales) {
    out[x.id] = nos.get(x.placementId ?? "") ?? null;
  }
  return out;
}
