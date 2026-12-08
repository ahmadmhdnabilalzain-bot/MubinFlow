import type { DemoData } from "../demo/data/types";
import { seatHolders, seatRole } from "../demo/seats";
import { personaOf, type SignedIn } from "../demo/sign-in";
import { titleOf } from "../broker-book/staff";
import type { GrantId } from "../nav/seats";
import { parseHash } from "../demo/route";
import { salespersonOf } from "../broker-book/staff";

/**
 * The broker's start screen: who is looking at the demo. Pure rules
 * (no React, no clock): when it shows, which person each card signs
 * in as, and which links a card opens. The screen itself is
 * StartScreen.tsx.
 */

/** Home, or an address with no page: nothing to open. */
export const noPage = (hash: string): boolean =>
  /^(#\/?(home\/?)?)?$/.test(hash);

/**
 * The start screen shows only for the broker company, when nobody is
 * signed in and the address names no page. A deep link, a signed-in
 * browser and the bank all keep their own behaviour.
 */
export function startScreenShows(a: { signedIn: boolean; hash: string;
  broker: boolean }): boolean {
  return a.broker && !a.signedIn && (noPage(a.hash) ||
    clientAddress(a.hash));
}

/** An address inside the customer app (`#/client`, `#/client/...`). Its
 * invite link (`#/client-invite/...`) is another page and is not one. */
export const clientAddress = (hash: string): boolean =>
  /^#\/client(\/|$)/.test(hash);

export type DoorId = "customer" | "company" | "brokerage";
export const DOORS: readonly DoorId[] = ["customer", "company",
  "brokerage"];

/** A person of the customer door. `clientId` null: no policy yet. */
export interface Customer {
  id: string;
  clientId: string | null;
  name: string;
  line: string;
}

export const CUSTOMERS: readonly Customer[] = [
  { id: "faisal", clientId: "cli-053", name: "Faisal Barakat",
    line: "A family: cars and family health cover." },
  { id: "nadia", clientId: "cli-099", name: "Nadia Aziz",
    line: "Single: motor cover only." },
  { id: "mazen", clientId: "cli-016", name: "Mazen Farouk",
    line: "A household: several cars and family health." },
  { id: "visitor", clientId: null, name: "New visitor, no policy yet",
    line: "Opens the online quote journeys." },
];

/** What a customer card signs in as (the client seat the app has). */
export const customerSignIn = (clientId: string): SignedIn =>
  ({ role: "employee", meId: null, clientId });

/** The online quote journeys a new visitor may open (their pages are
 * built by other sessions: `journeyReady` says whether one is in). */
export const JOURNEYS = [
  { id: "motor", name: "Get a motor quote", hash: "#/get-quote/motor" },
  { id: "health", name: "Get a health quote", hash: "#/get-quote/health" },
  { id: "home", name: "Get a home quote", hash: "#/get-quote/home" },
] as const;

/** The quotations a new company may ask for with no account. */
export const COMPANY_JOURNEYS = [
  { id: "fleet", name: "Quote company vehicles",
    hash: "#/get-quote/fleet" },
  { id: "group-medical", name: "Quote staff medical cover",
    hash: "#/get-quote/group-medical" },
  { id: "property", name: "Quote property",
    hash: "#/get-quote/property" },
] as const;

/** True once the address names a page this build has. */
export const journeyReady = (hash: string): boolean =>
  !parseHash(hash).unknown;

/** What a company-contact card signs in as: the company's client
 * seat, with the contact saying who is asking (broker-client/
 * contacts.ts). */
export const contactSignIn = (companyId: string, contactId: string)
  : SignedIn => ({ role: "employee", meId: null, clientId: companyId,
  contactId });

export const COMPANY_NAME = "Harbour Demo Logistics LLC";

/** One card of the brokerage door. */
export interface StaffSeat {
  key: string;
  /** The person's id in the demo's people. */
  personId: string;
  who: SignedIn;
  /** The seat in words. */
  seat: string;
  /** One line: what this person sees. */
  sees: string;
}

const holderOf = (d: DemoData, grant: GrantId): string | undefined =>
  Object.entries(seatHolders(d)).find(([, g]) => g.includes(grant))?.[0];

/** The six staff seats, in the order the presenter tells the story. */
export function staffSeats(d: DemoData): StaffSeat[] {
  const out: StaffSeat[] = [];
  const persona = (key: string, role: "gm" | "manager" | "employee" | "hr",
    seat: string, sees: string): void => {
    out.push({ key, personId: personaOf(d, role), who: { role,
      meId: null }, seat, sees });
  };
  const held = (key: string, grant: GrantId, seat: string,
    sees: string): void => {
    const id = holderOf(d, grant);
    if (id === undefined) return;
    const grants = seatHolders(d)[id] ?? [];
    out.push({ key, personId: id, who: { role: seatRole(grants), meId: id,
      grants }, seat, sees });
  };
  persona("gm", "gm", "Principal broker",
    "The whole brokerage: sales, claims, money and the team.");
  persona("manager", "manager", "Sales team manager",
    "Sees the whole book and assigns leads.");
  persona("employee", "employee",
    titleOf(personaOf(d, "employee")) ?? "Account handler",
    "Sees only their own leads and clients.");
  const second = d.people.people().find((e) =>
    e.name.en === "Aisha Al Muhairi");
  if (second !== undefined) {
    out.push({ key: "salesperson", personId: second.id, who: {
      role: "employee", meId: second.id },
    // The title is the slot table's (broker-book staff.ts), the same
    // one every page shows once the person is signed in.
    seat: titleOf(second.id) ?? "Account handler",
    sees: "Sees only their own leads and clients." });
  }
  held("finance", "finance_officer", "Finance officer",
    "Premiums, insurer payments, commission and VAT.");
  held("accountant", "accountant", "Accountant",
    "Commission statements and the ledger.");
  persona("hr", "hr", "HR",
    "People, pay and producer commission in the pay run.");
  return out;
}
