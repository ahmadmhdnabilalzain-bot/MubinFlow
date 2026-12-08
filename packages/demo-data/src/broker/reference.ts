import type {
  Facility, HospitalNetwork, Insurer, StaffSlot, Tpa,
} from "./types";

/** The staff slots, with the seat each is meant for (F0a builds them). */
export const STAFF_SLOTS: readonly { slot: StaffSlot; seat: string;
  role: string }[] = [
  { slot: "PB-01", seat: "gm", role: "Principal broker" },
  { slot: "SM-01", seat: "manager", role: "Sales team manager" },
  { slot: "PR-01", seat: "employee", role: "Producer" },
  { slot: "PR-02", seat: "employee", role: "Producer" },
  { slot: "PR-03", seat: "employee", role: "Producer" },
  { slot: "AH-01", seat: "employee", role: "Account handler" },
  { slot: "AH-02", seat: "employee", role: "Account handler" },
  { slot: "BO-01", seat: "finance_officer", role: "Back office" },
  { slot: "BO-02", seat: "accountant", role: "Back office" },
];

export const PRODUCERS: readonly StaffSlot[] = ["PR-01", "PR-02", "PR-03"];
export const HANDLERS: readonly StaffSlot[] = ["AH-01", "AH-02"];

/** Share of each policy's commission, in basis points. */
export const SPLIT_BPS = { producer: 5000, handler: 1500, house: 3500 };

const c = (name: string, phone: string, email: string) =>
  ({ name, phone, email });

/** Six fictional insurers; commission rates are SAMPLE figures. */
export const INSURERS: readonly Insurer[] = [
  { id: "ins-najma", name: "Najma Demo Insurance", model: "conventional",
    lines: ["motor", "medical"],
    commissionBps: { motor: 1200n, medical_individual: 650n,
      medical_group: 800n, home: 1500n },
    claimsContact: c("Salim Demo", "+971 4 555 0101",
      "claims@najma.demo.example"),
    paymentTerms: { premiumDueDays: 30, commissionPaidByDay: 15,
      note: "30 days credit; commission with the monthly statement" } },
  { id: "ins-wahat", name: "Wahat Demo Takaful", model: "takaful",
    lines: ["motor", "medical"],
    commissionBps: { motor: 1100n, medical_individual: 600n,
      medical_group: 750n, home: 1400n },
    claimsContact: c("Huda Demo", "+971 2 555 0102",
      "claims@wahat.demo.example"),
    paymentTerms: { premiumDueDays: 45, commissionPaidByDay: 20,
      note: "45 days credit; commission paid by the 20th" } },
  { id: "ins-sadaf", name: "Sadaf Demo Assurance", model: "conventional",
    lines: ["motor", "medical"],
    commissionBps: { motor: 1000n, medical_individual: 700n,
      medical_group: 900n, home: 1600n },
    claimsContact: c("Jamal Demo", "+971 6 555 0103",
      "claims@sadaf.demo.example"),
    paymentTerms: { premiumDueDays: 30, commissionPaidByDay: 10,
      note: "30 days credit; commission paid by the 10th" } },
  { id: "ins-ofuq", name: "Ofuq Demo Insurance", model: "conventional",
    lines: ["motor", "medical"],
    commissionBps: { motor: 1250n, medical_individual: 550n,
      medical_group: 700n, home: 1300n },
    claimsContact: c("Rania Demo", "+971 4 555 0104",
      "claims@ofuq.demo.example"),
    paymentTerms: { premiumDueDays: 60, commissionPaidByDay: 25,
      note: "60 days credit; commission paid by the 25th" } },
  { id: "ins-hayat", name: "Hayat Demo Health Cover",
    model: "conventional", lines: ["medical"],
    commissionBps: { motor: 0n, medical_individual: 750n,
      medical_group: 950n, home: 0n },
    claimsContact: c("Dina Demo", "+971 2 555 0105",
      "claims@hayat.demo.example"),
    paymentTerms: { premiumDueDays: 30, commissionPaidByDay: 15,
      note: "30 days credit; commission with the monthly statement" } },
  { id: "ins-mizan", name: "Mizan Demo Motor Cover",
    model: "conventional", lines: ["motor"],
    commissionBps: { motor: 1350n, medical_individual: 0n,
      medical_group: 0n, home: 0n },
    claimsContact: c("Tariq Demo", "+971 6 555 0106",
      "claims@mizan.demo.example"),
    paymentTerms: { premiumDueDays: 30, commissionPaidByDay: 12,
      note: "30 days credit; commission paid by the 12th" } },
];

export const MOTOR_INSURER_IDS = INSURERS
  .filter((i) => i.lines.includes("motor")).map((i) => i.id);
export const MEDICAL_INSURER_IDS = INSURERS
  .filter((i) => i.lines.includes("medical")).map((i) => i.id);

/** Three fictional health administrators (TPAs). */
export const TPAS: readonly Tpa[] = [
  { id: "tpa-nabd", name: "Nabd Demo Health Administration",
    contact: c("Ola Demo", "+971 4 555 0201", "ops@nabd.demo.example"),
    preAuthTurnaroundDays: 1,
    insurerIds: ["ins-najma", "ins-hayat"] },
  { id: "tpa-qamar", name: "Qamar Demo Care Services",
    contact: c("Zaid Demo", "+971 2 555 0202", "ops@qamar.demo.example"),
    preAuthTurnaroundDays: 2,
    insurerIds: ["ins-wahat", "ins-ofuq"] },
  { id: "tpa-sahl", name: "Sahl Demo Claims Management",
    contact: c("Maha Demo", "+971 6 555 0203", "ops@sahl.demo.example"),
    preAuthTurnaroundDays: 3,
    insurerIds: ["ins-sadaf"] },
];

/** The administrator for an insurer's medical business. */
export const tpaForInsurer = (insurerId: string): string =>
  (TPAS.find((t) => t.insurerIds.includes(insurerId)) ?? TPAS[0]!).id;

const f = (networkId: string, n: number, name: string,
  kind: Facility["kind"], emirate: Facility["emirate"]): Facility =>
  ({ id: `${networkId}-${String(n).padStart(2, "0")}`, networkId, name,
    kind, emirate });

const PREMIER: Facility[] = [
  f("net-premier", 1, "Falaj Demo Hospital", "hospital", "Dubai"),
  f("net-premier", 2, "Tilal Demo Medical Centre", "hospital", "Dubai"),
  f("net-premier", 3, "Sahab Demo Specialist Hospital", "hospital",
    "Abu Dhabi"),
  f("net-premier", 4, "Jumana Demo Women's Hospital", "hospital",
    "Abu Dhabi"),
  f("net-premier", 5, "Raha Demo Hospital", "hospital", "Sharjah"),
  f("net-premier", 6, "Marjan Demo Heart Clinic", "clinic", "Dubai"),
];
const STANDARD: Facility[] = [
  f("net-standard", 1, "Nakhla Demo Hospital", "hospital", "Dubai"),
  f("net-standard", 2, "Safa Demo Polyclinic", "clinic", "Dubai"),
  f("net-standard", 3, "Rawan Demo Hospital", "hospital", "Abu Dhabi"),
  f("net-standard", 4, "Wadi Demo Family Clinic", "clinic", "Abu Dhabi"),
  f("net-standard", 5, "Yasmin Demo Hospital", "hospital", "Sharjah"),
  f("net-standard", 6, "Qasba Demo Medical Clinic", "clinic", "Sharjah"),
];
const ESSENTIAL: Facility[] = [
  f("net-essential", 1, "Hamra Demo Clinic", "clinic", "Dubai"),
  f("net-essential", 2, "Dana Demo Medical Clinic", "clinic", "Dubai"),
  f("net-essential", 3, "Lulwa Demo Day Clinic", "clinic", "Abu Dhabi"),
  f("net-essential", 4, "Shams Demo Polyclinic", "clinic", "Abu Dhabi"),
  f("net-essential", 5, "Nadra Demo Care Point", "clinic", "Sharjah"),
  f("net-essential", 6, "Bahar Demo Hospital", "hospital", "Sharjah"),
];

export const NETWORKS: readonly HospitalNetwork[] = [
  { id: "net-premier", name: "Premier Demo Network", tier: "premier",
    facilities: PREMIER },
  { id: "net-standard", name: "Standard Demo Network", tier: "standard",
    facilities: STANDARD },
  { id: "net-essential", name: "Essential Demo Network",
    tier: "essential", facilities: ESSENTIAL },
];

export const ALL_FACILITIES: readonly Facility[] =
  NETWORKS.flatMap((n) => n.facilities);
