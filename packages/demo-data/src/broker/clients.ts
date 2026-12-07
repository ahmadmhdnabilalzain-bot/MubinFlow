import { fakeEmiratesId } from "../fake-ids";
import { seededRng, type Rng } from "../rng";
import { addDays } from "./dates";
import { HANDLERS, PRODUCERS } from "./reference";
import { PersonNames, type Gender } from "./names";
import type {
  BrokerClient, Channel, ConsentPurpose, ConsentRecord, Emirate,
  Household, HouseholdRelation, LeadSource, StaffSlot,
} from "./types";
import { BROKER_TODAY } from "./types";
import { pad, pick, pickWeighted, SEED } from "./util";

/**
 * Clients: 15 companies and 105 people (households and singles).
 * Names are invented combinations; every company carries "Demo".
 */

export const FIRST_F = ["Amira", "Layla", "Noor", "Salma", "Reem", "Hana",
  "Dalia", "Mariam", "Farah", "Yasmin", "Rima", "Sara", "Lina", "Aisha",
  "Maya", "Joanna", "Priya", "Nadia"];
export const FIRST_M = ["Omar", "Khalid", "Tariq", "Faisal", "Yousef", "Rashid",
  "Hamdan", "Saif", "Nabil", "Adel", "Karim", "Ravi", "Imran", "Daniel",
  "Mazen", "Sami", "Walid", "Anand"];
export const LAST = ["Haddad", "Mansoor", "Qasim", "Darwish", "Nasser", "Karam",
  "Saleh", "Farouk", "Barakat", "Khoury", "Rahman", "Iyer", "Malik",
  "Fernandes", "Hashmi", "Sabbagh", "Zaman", "Aziz", "Costa", "Younis"];
const NATIONALITIES: readonly (readonly [string, number])[] = [
  ["Emirati", 14], ["Indian", 22], ["Pakistani", 14], ["Egyptian", 12],
  ["Jordanian", 9], ["Lebanese", 8], ["Filipino", 8], ["British", 6],
  ["Sudanese", 4], ["Syrian", 3]];
const SOURCES: readonly (readonly [LeadSource, number])[] = [
  ["referral", 28], ["walk_in", 10], ["website", 22], ["campaign", 12],
  ["partner", 14], ["renewal_inbound", 8], ["cold_call", 6]];
const CHANNELS: readonly (readonly [Channel, number])[] = [
  ["whatsapp", 45], ["call", 22], ["email", 25], ["sms", 8]];
const EMIRATES: readonly (readonly [Emirate, number])[] = [
  ["Dubai", 55], ["Abu Dhabi", 25], ["Sharjah", 20]];

/** Fictional neighbourhoods, one list per emirate: a second household
 * with a family name already used is told apart by where it lives. */
const AREAS: Readonly<Record<Emirate, readonly string[]>> = {
  "Dubai": ["Jumeirah", "Deira", "Al Barsha", "Mirdif", "Al Quoz"],
  "Abu Dhabi": ["Khalidiyah", "Mushrif", "Al Reem", "Bateen"],
  "Sharjah": ["Al Majaz", "Al Nahda", "Muwaileh", "Al Khan"],
};

/** `Khoury household`, or `Khoury household (Jumeirah)` when that name
 * is taken; no random draw, so no other figure in the book moves. */
export function householdName(last: string, emirate: Emirate,
  taken: Set<string>): string {
  const plain = `${last} household`;
  const options = [plain, ...AREAS[emirate].map((a) => `${plain} (${a})`)];
  const name = options.find((o) => !taken.has(o)) ??
    `${plain} (${emirate} ${taken.size + 1})`;
  taken.add(name);
  return name;
}

export const COMPANY_COUNT = 15;
export const PERSON_COUNT = 105;

interface CompanySeed { name: string; industry: string; staff: number;
  emirate: Emirate }

/** The first six carry group medical; the first two run a fleet. */
export const COMPANY_SEEDS: readonly CompanySeed[] = [
  { name: "Harbour Demo Logistics LLC", industry: "Logistics",
    staff: 42, emirate: "Dubai" },
  { name: "Dunes Demo Facilities Services LLC",
    industry: "Facilities services", staff: 36, emirate: "Abu Dhabi" },
  { name: "Pearl Demo Interiors FZ-LLC", industry: "Interior fit-out",
    staff: 28, emirate: "Dubai" },
  { name: "Sand Demo Catering LLC", industry: "Catering", staff: 24,
    emirate: "Sharjah" },
  { name: "Palm Demo Dental Group", industry: "Healthcare services",
    staff: 20, emirate: "Dubai" },
  { name: "Crest Demo Engineering Consultants", industry: "Engineering",
    staff: 18, emirate: "Abu Dhabi" },
  { name: "Olive Demo Trading Co", industry: "Wholesale trade",
    staff: 12, emirate: "Sharjah" },
  { name: "Tidal Demo Marine Supplies", industry: "Marine supplies",
    staff: 9, emirate: "Dubai" },
  { name: "Asal Demo Bakery LLC", industry: "Food retail", staff: 14,
    emirate: "Sharjah" },
  { name: "Mosaic Demo Printing Press", industry: "Printing", staff: 11,
    emirate: "Sharjah" },
  { name: "Coral Demo Travel Desk", industry: "Travel services",
    staff: 8, emirate: "Dubai" },
  { name: "Zenith Demo Auto Parts", industry: "Auto parts", staff: 16,
    emirate: "Abu Dhabi" },
  { name: "Lotus Demo Beauty Studio", industry: "Personal care",
    staff: 7, emirate: "Dubai" },
  { name: "Granite Demo Building Materials", industry: "Construction supply",
    staff: 18, emirate: "Abu Dhabi" },
  { name: "Mirage Demo Event Services", industry: "Events", staff: 10,
    emirate: "Dubai" },
];

const ROLES = ["HR manager", "Finance manager", "Owner", "Office manager"];

const phone = (rng: Rng): string =>
  `+971 5${rng.int(0, 8)} 555 ${pad(rng.int(0, 9999), 4)}`;
const landline = (rng: Rng, e: Emirate): string =>
  `+971 ${e === "Dubai" ? 4 : e === "Abu Dhabi" ? 2 : 6} 555 ${
    pad(rng.int(0, 9999), 4)}`;
const slug = (s: string): string => s.toLowerCase()
  .replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");

/** A date `base` plus a seeded spread of days. */
export const around = (rng: Rng, base: string, lo: number,
  hi: number): string =>
  addDays(base, rng.int(lo, hi));

/** Visa expiry: a share falls inside the next 90 days or just past. */
export function visaExpiry(rng: Rng): string {
  const r = rng.int(1, 100);
  if (r <= 6) return around(rng, BROKER_TODAY, -25, -1);
  if (r <= 18) return around(rng, BROKER_TODAY, 0, 30);
  if (r <= 32) return around(rng, BROKER_TODAY, 31, 90);
  return around(rng, BROKER_TODAY, 91, 900);
}

export interface ClientBlock {
  clients: BrokerClient[];
  households: Household[];
  consents: ConsentRecord[];
}

/**
 * `names` holds every person name claimed so far in the book, so the
 * clients, their contacts and everyone built after them stay unique.
 */
export function buildClients(names: PersonNames): ClientBlock {
  const rng = seededRng(SEED.clients);
  const clients: BrokerClient[] = [];
  const households: Household[] = [];
  let n = 0;
  let eidN = 1000;
  const nextId = (): string => `cli-${pad(++n, 3)}`;
  const staff = (): { producer: StaffSlot; handler: StaffSlot } =>
    ({ producer: pick(rng, PRODUCERS), handler: pick(rng, HANDLERS) });

  // A contact's name is claimed after every client's (see the end of
  // this function), so a client never loses its name to a contact.
  const contactSlots: { company: BrokerClient; first: string;
    last: string; domain: string }[] = [];
  COMPANY_SEEDS.forEach((s, i) => {
    const first = pick(rng, [...FIRST_F, ...FIRST_M]);
    const last = pick(rng, LAST);
    const id = nextId();
    const company: BrokerClient = { id, kind: "company", name: s.name,
      segment: "company", phone: landline(rng, s.emirate),
      email: `accounts@${slug(s.name.split(" ")[0]!)}.demo.example`,
      emirate: s.emirate, preferredChannel: pick(rng,
        ["email", "call", "whatsapp"] as Channel[]),
      contactPerson: { name: "", role: pick(rng, ROLES),
        phone: phone(rng), email: "" },
      tradeLicenceNo: `TL-DEMO-${pad(i + 1, 4)}`,
      trn: `1009${pad(8800 + i, 11)}`, industry: s.industry,
      employeeCount: s.staff, leadSource: pickWeighted(rng, SOURCES),
      clientSince: around(rng, "2020-01-01", 0, 2300), ...staff() };
    clients.push(company);
    contactSlots.push({ company, first, last,
      domain: slug(s.name.split(" ")[0]!) });
  });

  const newPerson = (name: string, base: Partial<BrokerClient>,
    birthYear: number, nationality: string, emirate: Emirate,
    st: { producer: StaffSlot; handler: StaffSlot }): BrokerClient => {
    const id = nextId();
    const eid = fakeEmiratesId(birthYear, ++eidN);
    const expat = nationality !== "Emirati";
    const mm = pad(rng.int(1, 12), 2);
    const dd = pad(rng.int(1, 28), 2);
    return { id, kind: "individual", name, segment: "individual",
      dob: `${birthYear}-${mm}-${dd}`, nationality,
      emiratesId: eid.value, emiratesIdMasked: eid.masked,
      emiratesIdExpiry: around(rng, BROKER_TODAY, 40, 1300),
      ...(expat ? { visaExpiry: visaExpiry(rng), visaEmirate: emirate }
        : {}),
      phone: phone(rng),
      email: `${slug(name)}@mail.demo.example`, emirate,
      preferredChannel: pickWeighted(rng, CHANNELS),
      leadSource: pickWeighted(rng, SOURCES),
      clientSince: around(rng, "2019-01-01", 0, 2800), ...st, ...base };
  };
  const given = (female: boolean): string =>
    pick(rng, female ? FIRST_F : FIRST_M);
  const personName = (female: boolean, surname: string): string =>
    names.claim(given(female), surname, female ? "female" : "male").name;

  // Households: head, spouse, children, a parent now and then.
  const householdNames = new Set<string>();
  let people = 0;
  let h = 0;
  while (people < 78) {
    h++;
    const emirate = pickWeighted(rng, EMIRATES);
    const nat = pickWeighted(rng, NATIONALITIES);
    const last = pick(rng, LAST);
    const st = staff();
    const headFemale = rng.int(1, 5) === 1;
    const headYear = rng.int(1966, 1992);
    const head = newPerson(personName(headFemale, last), {
      segment: "household_head", relation: "head" },
      headYear, nat, emirate, st);
    clients.push(head);
    const hid = `hh-${pad(h, 3)}`;
    head.householdId = hid;
    const childIds: string[] = [];
    const bene: string[] = [];
    let spouseId: string | undefined;
    const member = (rel: HouseholdRelation, female: boolean,
      year: number): BrokerClient => {
      const p = newPerson(personName(female, last), {
        segment: "household_member", relation: rel,
        householdId: hid, dependantOfId: head.id }, year, nat, emirate,
        st);
      p.phone = head.phone;
      if (rel !== "parent") p.leadSource = head.leadSource;
      clients.push(p);
      return p;
    };
    if (rng.int(1, 100) <= 85) {
      const sp = member("spouse", !headFemale,
        headYear + rng.int(-4, 4));
      sp.isBeneficiary = true;
      spouseId = sp.id;
      bene.push(sp.id);
      const kids = pickWeighted(rng, [[0, 2], [1, 3], [2, 4], [3, 2]]);
      for (let k = 0; k < kids; k++) {
        const kid = member("child", rng.int(0, 1) === 1,
          Math.max(headYear + 22, 2008) + rng.int(0, 14));
        kid.isBeneficiary = rng.int(0, 1) === 1;
        childIds.push(kid.id);
        if (kid.isBeneficiary) bene.push(kid.id);
      }
    }
    if (rng.int(1, 8) === 1) {
      member("parent", rng.int(0, 1) === 1, headYear - 28);
    }
    const hh: Household = { id: hid,
      name: householdName(last, emirate, householdNames),
      headId: head.id, childIds, beneficiaryIds: bene,
      ...(spouseId ? { spouseId } : {}) };
    households.push(hh);
    people = clients.length - COMPANY_COUNT;
  }
  while (clients.length < COMPANY_COUNT + PERSON_COUNT) {
    const female = rng.int(0, 1) === 1;
    const single = given(female);
    const surname = pick(rng, LAST);
    clients.push(newPerson(names.claim(single, surname,
      female ? "female" : "male").name, {},
    rng.int(1960, 2000), pickWeighted(rng, NATIONALITIES),
    pickWeighted(rng, EMIRATES), staff()));
  }
  for (const slot of contactSlots) {
    const who = names.claim(slot.first, slot.last,
      FIRST_F.includes(slot.first) ? "female" : "male");
    const cp = slot.company.contactPerson!;
    const email = `${slug(who.first)}.${slug(who.last)}@${slot.domain}`;
    slot.company.contactPerson = { ...cp, name: who.name,
      email: `${email}.demo.example` };
  }
  return { clients, households,
    consents: buildConsents(clients, rng) };
}

const PURPOSES: readonly ConsentPurpose[] =
  ["marketing", "call_recording", "data_sharing"];

function buildConsents(clients: readonly BrokerClient[], rng: Rng)
  : ConsentRecord[] {
  const out: ConsentRecord[] = [];
  let n = 0;
  for (const c of clients) {
    for (const purpose of PURPOSES) {
      const granted = purpose === "marketing" ? rng.int(1, 100) <= 70
        : purpose === "call_recording" ? rng.int(1, 100) <= 82
          : rng.int(1, 100) <= 93;
      const how = pickWeighted(rng, [
        ["in_person", 22], ["web_form", 30], ["whatsapp", 20],
        ["email", 18], ["call", 10]] as const);
      const when = (lo: number, hi: number): string =>
        `${addDays(c.clientSince, rng.int(lo, hi))}T${pad(rng.int(8, 17),
          2)}:${pad(rng.int(0, 59), 2)}`;
      const first: ConsentRecord = { id: `cns-${pad(++n, 4)}`,
        clientId: c.id, purpose, granted, channel: how,
        at: when(0, 3), recordedBy: c.handler };
      out.push(first);
      // A later change of mind for some: the latest record wins.
      if (rng.int(1, 100) <= 12) {
        out.push({ id: `cns-${pad(++n, 4)}`, clientId: c.id, purpose,
          granted: !granted, channel: "whatsapp",
          at: `${addDays(BROKER_TODAY, -rng.int(5, 200))}T10:${pad(
            rng.int(0, 59), 2)}`, recordedBy: c.handler });
      }
    }
  }
  return out;
}
