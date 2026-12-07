import { fils } from "@payroll/engine";
import { addDays } from "./days";
import type { BrokerBook } from "../broker-quotes/source";
import { NEW_CLIENT_PREFIX } from "./client";
import type { FunnelState } from "./state";
import { journeysOf } from "./state";
import type { Journey } from "./types";
import { addYears, chassisOf } from "./validate";

/**
 * The broker book as the public journeys leave it (pure): every PAID
 * journey adds its client (when new), vehicle, policy and documents;
 * `withFunnelMoney` adds the premium invoice and the receipt too.
 * Two doors, because the premium book already raises the invoice of
 * an issued policy from the desk's placement (broker-premiums/
 * issued.ts) and must not meet it twice: the premium book reads the
 * base only, the client's app reads both. With no paid journey the
 * book itself comes back, so every reader stays as it was.
 */
type Client = BrokerBook["clients"][number];
type Vehicle = BrokerBook["vehicles"][number];
type Policy = BrokerBook["policies"][number];
type Doc = BrokerBook["documents"][number];
type Invoice = BrokerBook["invoices"][number];
type Payment = BrokerBook["payments"][number];

const EMIRATE: Record<string, Client["emirate"]> = {
  dubai: "Dubai", abu_dhabi: "Abu Dhabi", sharjah: "Sharjah" };

const paidOf = (f: FunnelState): Journey[] =>
  journeysOf(f).filter((j) => j.status === "paid" && j.clientId !== null);

const num = (id: string): string => id.replace(/^fj-/, "");

export const isNewClient = (id: string): boolean =>
  id.startsWith(NEW_CLIENT_PREFIX);

const NAMES: Record<string, string> = {
  card: "Vehicle registration card", test: "Vehicle test certificate",
};

export function clientOf(j: Journey): Client {
  return { id: j.clientId as string, kind: "individual", name: j.about.name,
    segment: "individual", dob: j.car.dob, phone: j.about.mobile,
    email: j.about.email, emirate: EMIRATE[j.about.emirate] ?? "Dubai",
    preferredChannel: "whatsapp", leadSource: "website",
    clientSince: j.paidOn as string, producer: "PR-01", handler: "AH-01" };
}

export function vehicleOf(j: Journey): Vehicle {
  const c = j.car;
  return { id: `veh-fn-${num(j.id)}`, ownerId: j.clientId as string,
    make: c.make, model: `${c.model} ${c.trim}`.trim(),
    year: Number(c.year), class: c.body,
    use: c.privateUse ? "private" : "business",
    valueFils: fils(BigInt(Math.round(Number(c.value))) * 100n),
    plate: c.mode === "new" ? "Not yet registered" : c.plate,
    registrationExpiry: addYears(j.paidOn as string, 1),
    colour: "Silver" };
}

const ADD_LABEL: Record<string, string> = {
  agency_repair: "agency repair", roadside_help: "roadside help",
  replacement_car: "replacement car",
  personal_accident: "personal accident", gcc_cover: "GCC cover",
  off_road: "off-road cover",
};

export function policyOf(j: Journey, excessText: string): Policy {
  const ticks = j.addOns[`${j.choice?.cover}:${j.choice?.insurerId}`] ?? [];
  const added = ticks.map((a) => ADD_LABEL[a] ?? a).join(", ");
  const paid = j.paidOn as string;
  const comp = j.choice?.cover === "comprehensive";
  return { id: `pol-fn-${num(j.id)}`, policyNo: j.policyNo as string,
    clientId: j.clientId as string, kind: comp ? "motor_comprehensive"
      : "motor_third_party", insurerId: j.choice?.insurerId ?? "",
    planName: comp ? "Comprehensive" : "Third party", status: "live",
    start: paid, end: addDays(addYears(paid, 1), -1),
    sumInsuredFils: fils(BigInt(Math.round(Number(j.car.value))) * 100n),
    limits: `${excessText}${added === "" ? "" : `; Chosen: ${added}`}`,
    premiumFils: fils(BigInt(j.netFils)), vatFils: fils(BigInt(j.vatFils)),
    totalFils: fils(BigInt(j.totalFils)), vehicleIds: [`veh-fn-${num(j.id)}`],
    coveredClientIds: [], memberIds: [], producer: "PR-01",
    handler: "AH-01", issuedOn: paid };
}

function docsOf(j: Journey): Doc[] {
  const base = { clientId: j.clientId as string,
    vehicleId: `veh-fn-${num(j.id)}`, uploadedOn: j.paidOn as string,
    uploadedBy: "AH-01" as const, sample: true as const };
  const pol = `pol-fn-${num(j.id)}`;
  const out: Doc[] = [];
  if (j.car.mode === "registered") {
    out.push({ ...base, id: `doc-fn-${num(j.id)}-card`,
      kind: "registration_card", title: NAMES["card"] as string,
      fileName: `registration-card-${chassisOf(j.car.chassis).slice(-6)
        .toLowerCase()}.pdf` });
  }
  out.push({ ...base, id: `doc-fn-${num(j.id)}-schedule`,
    kind: "policy_schedule", policyId: pol,
    title: `Policy schedule, ${j.policyNo}`,
    fileName: `policy-schedule-${(j.policyNo ?? "").toLowerCase()}.pdf`,
    issuedOn: j.paidOn as string },
  { ...base, id: `doc-fn-${num(j.id)}-cert`, kind: "certificate",
    policyId: pol, title: `Insurance certificate, ${j.certificateNo}`,
    fileName: `certificate-${(j.certificateNo ?? "").toLowerCase()}.pdf`,
    issuedOn: j.paidOn as string });
  return out;
}

/** The excess line the policy keeps, from the insurer's own rating. */
const excessOf = (book: BrokerBook, j: Journey): string => {
  const r = book.rating.motor.find((m) => m.insurerId === j.choice?.insurerId);
  return j.choice?.cover === "comprehensive" && r !== undefined
    ? `Excess AED ${(Number(r.excessFils) / 100).toLocaleString("en-GB")}`
    : "Third party liability";
};

export function withFunnelBase(book: BrokerBook,
  f: FunnelState | undefined): BrokerBook {
  if (f === undefined) return book;
  const paid = paidOf(f);
  if (paid.length === 0) return book;
  const have = new Set(book.clients.map((c) => c.id));
  const fresh: Client[] = [];
  for (const j of paid) {
    if (!have.has(j.clientId as string)) {
      have.add(j.clientId as string);
      fresh.push(clientOf(j));
    }
  }
  return { ...book, clients: [...book.clients, ...fresh],
    vehicles: [...book.vehicles, ...paid.map(vehicleOf)],
    policies: [...book.policies, ...paid.map((j) =>
      policyOf(j, excessOf(book, j)))],
    documents: [...book.documents, ...paid.flatMap(docsOf)] };
}

export function withFunnelMoney(book: BrokerBook,
  f: FunnelState | undefined): BrokerBook {
  if (f === undefined) return book;
  const paid = paidOf(f);
  if (paid.length === 0) return book;
  const inv: Invoice[] = paid.map((j) => ({ id: `inv-fn-${num(j.id)}`,
    invoiceNo: j.invoiceNo as string, clientId: j.clientId as string,
    policyId: `pol-fn-${num(j.id)}`, kind: "premium",
    issuedOn: j.paidOn as string, dueOn: j.paidOn as string,
    netFils: fils(BigInt(j.netFils)), vatFils: fils(BigInt(j.vatFils)),
    totalFils: fils(BigInt(j.totalFils)), status: "paid" }));
  const pay: Payment[] = paid.map((j) => ({ id: j.receiptNo as string,
    invoiceId: `inv-fn-${num(j.id)}`, clientId: j.clientId as string,
    at: `${j.paidOn as string}T10:00`, amountFils: fils(BigInt(j.totalFils)),
    method: "card" }));
  return { ...book, invoices: [...book.invoices, ...inv],
    payments: [...book.payments, ...pay] };
}

/** Both doors together, for the client's own app. */
export const withFunnel = (book: BrokerBook,
  f: FunnelState | undefined): BrokerBook =>
  withFunnelMoney(withFunnelBase(book, f), f);
