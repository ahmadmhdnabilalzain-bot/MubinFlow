import type { BrokerBook, BrokerClient, StaffSlot } from "./source";
import { SLOT_EMP } from "../broker-book/staff";
import { IN_FORCE } from "./source";
import type { ConsentNote } from "../broker-compliance/model";
import { consentFor } from "../broker-compliance/model";
import type { ConsentState, Person } from "./model";

/**
 * Everyone the broker may write to, as one list: leads, contacts and
 * clients. Pure: the book, the sales rows and the consent answers come
 * in, the list comes out, sorted by key. A person who appears twice
 * (the same email in two lists) is kept once, as a client first, then a
 * contact, then a lead, so nobody gets a message twice.
 */
export interface LeadRow {
  id: string; name: string; contactName: string; email: string;
  owner: string;
}
export interface ContactRow {
  id: string; name: string; email: string; owner: string;
  isCompany: boolean;
}
export interface PeopleInput {
  book: BrokerBook;
  leads: readonly LeadRow[];
  contacts: readonly ContactRow[];
  consents: readonly ConsentNote[];
}

export const slotOwner = (slot: StaffSlot): string => SLOT_EMP[slot];

/** The staff slot a roster person holds (first one), read from the one
 * table in broker-book/staff.ts. */
const slotOfEmp = (owner: string): StaffSlot | undefined =>
  (Object.keys(SLOT_EMP) as StaffSlot[]).find((k) => SLOT_EMP[k] === owner);

/** How a handler is named inside a message ({handler}). */
export function handlerWord(owner: string): string {
  const slot = slotOfEmp(owner);
  if (slot === "PB-01") return "your principal broker";
  if (slot === "SM-01") return "your sales manager";
  return "your account handler";
}

/** How an owner is named in a filter. */
export function ownerLabel(owner: string): string {
  const role: Readonly<Record<string, string>> = {
    PB: "Principal broker", SM: "Sales team manager", PR: "Producer",
    AH: "Account handler" };
  const slot = slotOfEmp(owner);
  return slot === undefined ? "Team member"
    : role[slot.slice(0, 2)] ?? "Team member";
}

const firstWord = (name: string): string =>
  name.trim().split(/\s+/)[0] ?? "";

const monthOf = (day: string): string => day.slice(0, 7);

function consentOf(notes: readonly ConsentNote[], id: string)
  : ConsentState {
  const m = consentFor(notes, id).find((p) => p.purpose === "marketing");
  return m === undefined || m.status === "none" ? "none"
    : m.status === "given" ? "given" : "withdrawn";
}

function fromClient(c: BrokerClient, book: BrokerBook,
  notes: readonly ConsentNote[]): Person {
  const mine = book.policies.filter((p) => p.clientId === c.id
    && IN_FORCE.includes(p.status));
  const ends = mine.map((p) => p.end).sort();
  const who = c.kind === "company" && c.contactPerson !== undefined
    ? c.contactPerson.name : c.name;
  return {
    key: `client:${c.id}`, id: c.id, kind: "client", name: c.name,
    firstName: firstWord(who), isCompany: c.kind === "company",
    emirate: c.emirate, owner: SLOT_EMP[c.handler],
    holdsMotor: mine.some((p) => p.kind.startsWith("motor")),
    holdsMedical: mine.some((p) => p.kind.startsWith("medical")),
    renewalMonth: ends[0] === undefined ? "" : monthOf(ends[0]),
    consent: consentOf(notes, c.id),
  };
}

export function buildPeople(i: PeopleInput): Person[] {
  const seen = new Set<string>();
  const fresh = (email: string): boolean => {
    const k = email.trim().toLowerCase();
    if (k === "") return true;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  };
  const out: Person[] = [];
  for (const c of i.book.clients) {
    if (fresh(c.email)) out.push(fromClient(c, i.book, i.consents));
  }
  for (const c of i.contacts) {
    if (!fresh(c.email)) continue;
    out.push({ key: `contact:${c.id}`, id: c.id, kind: "contact",
      name: c.name, firstName: firstWord(c.name),
      isCompany: c.isCompany, emirate: "", owner: c.owner,
      holdsMotor: false, holdsMedical: false, renewalMonth: "",
      consent: "none" });
  }
  for (const l of i.leads) {
    if (!fresh(l.email)) continue;
    out.push({ key: `lead:${l.id}`, id: l.id, kind: "lead", name: l.name,
      firstName: firstWord(l.contactName === "" ? l.name
        : l.contactName),
      isCompany: false, emirate: "", owner: l.owner,
      holdsMotor: false, holdsMedical: false, renewalMonth: "",
      consent: "none" });
  }
  return out.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
