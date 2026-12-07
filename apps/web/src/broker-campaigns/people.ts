import type { BrokerBook, BrokerClient, StaffSlot } from "./source";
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

/** The staff slot to the roster id of the person who holds that seat
 * (the same table the sales desk uses, kept here so this module reads
 * no sales code). */
const SLOT_OWNER: Readonly<Record<StaffSlot, string>> = {
  "PB-01": "emp-001", "SM-01": "emp-016", "PR-01": "emp-017",
  "PR-02": "emp-017", "PR-03": "emp-016", "AH-01": "emp-017",
  "AH-02": "emp-016", "BO-01": "emp-026", "BO-02": "emp-027",
};

export const slotOwner = (slot: StaffSlot): string => SLOT_OWNER[slot];

/** How a handler is named inside a message ({handler}). */
export const HANDLER_WORD: Readonly<Record<string, string>> = {
  "emp-001": "your principal broker", "emp-016": "your sales manager",
  "emp-017": "your account handler",
};
export const handlerWord = (owner: string): string =>
  HANDLER_WORD[owner] ?? "your account handler";

/** How an owner is named in a filter: the person's name, then what
 * they do (names come from the roster, passed in by the screen). */
export const ownerLabel = (owner: string, name: string | undefined,
  job: string | undefined): string =>
  name === undefined ? owner : job === undefined ? name
    : `${name} (${job})`;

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
    emirate: c.emirate, owner: SLOT_OWNER[c.handler],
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
