import { fils, type Fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { addDays, diffDays, hoursBetween, shiftHours } from "./dates";
import { MOTOR_INSURER_IDS } from "./reference";
import type {
  BrokerClient, Claim, ClaimActor, ClaimDocumentKind, ClaimDocumentStatus,
  ClaimFollowUp, ClaimPhoto, ClaimRoute, ClaimStatusEntry, FaultSlip,
  Garage, InsurerClaimSettings, InsurerMessage, MotorClaimDetail,
  MotorClaimState, MotorPolicyTerms, MotorRating, PhotoAngle, Policy,
  Vehicle,
} from "./types";
import { BROKER_NOW, BROKER_TODAY, IN_FORCE } from "./types";
import { aed, aedText, bpsOf, pad, pick, SEED } from "./util";

/**
 * Motor claim data (W13, W14): the policy terms claims depend on, the
 * insurers' garage lists and follow-up targets, about 25 claims over
 * the three routes, and the shared claims inbox. All fictional.
 */

export const PHOTO_ANGLES: readonly PhotoAngle[] = ["front", "rear",
  "left-side", "right-side", "damage-close-up", "odometer"];

const FINANCE = ["Bahar Demo Finance", "Jawhar Demo Auto Finance",
  "Sanad Demo Leasing"];
const PREFIX: Record<string, string> = { "ins-najma": "NJM",
  "ins-wahat": "WHT", "ins-sadaf": "SDF", "ins-ofuq": "OFQ",
  "ins-mizan": "MZN" };

/** Follow-up targets (settings per insurer, not promises). */
export const CLAIM_SETTINGS: readonly InsurerClaimSettings[] = [
  { insurerId: "ins-najma", hoursToRegister: 24, hoursToIssueRepairOrder: 48 },
  { insurerId: "ins-wahat", hoursToRegister: 48, hoursToIssueRepairOrder: 72 },
  { insurerId: "ins-sadaf", hoursToRegister: 24, hoursToIssueRepairOrder: 48 },
  { insurerId: "ins-ofuq", hoursToRegister: 48, hoursToIssueRepairOrder: 72 },
  { insurerId: "ins-mizan", hoursToRegister: 24, hoursToIssueRepairOrder: 48 },
];

const GARAGE_WORDS = ["Sahab", "Dune", "Wadi", "Marsa", "Qasr", "Najd",
  "Burkan", "Ramal", "Sidra", "Tayf", "Zahir", "Mirbat", "Hajar", "Fajr",
  "Ghadir", "Jabal", "Khor", "Layali", "Mawj", "Nasim", "Oryx", "Rawda",
  "Safwa", "Wafra", "Yara", "Zaha", "Bayan", "Dalma", "Eram", "Fanar"];

export function buildGarages(): Garage[] {
  const rng = seededRng(SEED.claims + 7);
  const out: Garage[] = [];
  let w = 0;
  for (const ins of MOTOR_INSURER_IDS) {
    for (const emirate of ["Dubai", "Abu Dhabi", "Sharjah"] as const) {
      for (const agency of [true, false]) {
        out.push({ id: `gar-${ins.slice(4)}-${pad(out.length % 6 + 1, 2)}`,
          insurerId: ins, name: `${GARAGE_WORDS[w++]} Demo ${agency
            ? "Motors Agency Service" : "Body Shop"}`, emirate, agency,
          distanceKm: rng.int(3, 38) });
      }
    }
  }
  return out;
}

const DEPRECIATION = [{ upToYears: 1, bps: 1000n },
  { upToYears: 2, bps: 1500n }, { upToYears: 3, bps: 2000n },
  { upToYears: 5, bps: 2500n }, { upToYears: 99, bps: 3000n }];

export function buildMotorTerms(policies: readonly Policy[],
  rating: readonly MotorRating[]): MotorPolicyTerms[] {
  const rng = seededRng(SEED.claims + 3);
  const out: MotorPolicyTerms[] = [];
  for (const p of policies) {
    if (p.kind !== "motor_comprehensive" || p.status === "renewed") continue;
    const r = rating.find((x) => x.insurerId === p.insurerId)!;
    const mode = (k: string) => r.addOns.find((a) => a.kind === k)!.mode;
    const has = (k: string): boolean => mode(k) === "included"
      || (mode(k) === "optional" && rng.int(1, 100) <= 40);
    const agency = mode("agency_repair") === "included"
      || (mode("agency_repair") === "optional" && rng.int(1, 100) <= 35);
    const cash = rng.int(1, 100) <= 55;
    out.push({ policyId: p.id,
      repairType: agency ? "agency" : "network-garage",
      excessFils: r.excessFils,
      excessAppliesWhen: rng.int(1, 100) <= 60 ? "at-fault" : "always",
      replacementCar: has("replacement_car"),
      roadsideHelp: has("roadside_help"), cashSettlementAllowed: cash,
      insurerAgreementFirst: cash && rng.int(1, 100) <= 80,
      depreciation: DEPRECIATION,
      ...(rng.int(1, 100) <= 25 ? { financeCompany: pick(rng, FINANCE) }
        : {}) });
  }
  return out;
}

export const depreciationFor = (t: MotorPolicyTerms, ageYears: number)
  : bigint => t.depreciation.find((d) => ageYears <= d.upToYears)!.bps;

// ------------------------------------------------------- the claims

interface Scenario {
  route: ClaimRoute;
  /** The state the claim is in now. */
  state: MotorClaimState;
  /** Hours since the claim entered that state. */
  ageHours: number;
}

const s = (route: ClaimRoute, state: MotorClaimState, ageHours: number)
  : Scenario => ({ route, state, ageHours });

/** 25 claims. Two are past their follow-up target on the demo clock:
 * garage "sent-to-insurer" for 70 hours, and a garage claim still at
 * "surveyor-inspection" 160 hours after it was registered. */
const SCENARIOS: readonly Scenario[] = [
  s("garage", "closed", 400), s("garage", "closed", 900),
  s("garage", "closed", 1500), s("garage", "ready-for-collection", 20),
  s("garage", "in-repair", 60), s("garage", "in-repair", 130),
  s("garage", "parts-ordered", 30), s("garage", "repair-order-issued", 14),
  s("garage", "surveyor-inspection", 130), s("garage", "sent-to-insurer", 70),
  s("garage", "submitted", 3),
  s("reimbursement", "paid", 300), s("reimbursement", "paid", 700),
  s("reimbursement", "declined", 500),
  s("reimbursement", "insurer-reviewing", 40),
  s("reimbursement", "packet-sent", 18),
  s("reimbursement", "documents-complete", 10),
  s("reimbursement", "documents-needed", 28),
  s("reimbursement", "received", 5),
  s("total-loss", "closed", 600), s("total-loss", "settled", 90),
  s("total-loss", "checklist", 50), s("total-loss", "valuation", 20),
  s("total-loss", "valuation", 44), s("total-loss", "registered", 12),
];

const ROUTE_STATES: Record<ClaimRoute, readonly MotorClaimState[]> = {
  garage: ["surveyor-inspection", "repair-order-issued", "parts-ordered",
    "in-repair", "ready-for-collection", "closed"],
  reimbursement: ["documents-needed", "documents-complete", "packet-sent",
    "insurer-reviewing", "paid"],
  "total-loss": ["valuation", "checklist", "settled", "closed"],
};
const COMMON: readonly MotorClaimState[] = ["submitted", "received",
  "sent-to-insurer", "registered"];

/** Hours a claim spends before moving on from each state. */
const GAP: Partial<Record<MotorClaimState, readonly [number, number]>> = {
  submitted: [1, 4], received: [4, 20], "sent-to-insurer": [8, 20],
  registered: [26, 40], "surveyor-inspection": [26, 44],
  "repair-order-issued": [24, 48], "parts-ordered": [50, 110],
  "in-repair": [72, 190], "ready-for-collection": [12, 48],
  "documents-needed": [30, 90], "documents-complete": [4, 20],
  "packet-sent": [20, 30], "insurer-reviewing": [96, 250],
  valuation: [30, 60], checklist: [60, 120], settled: [20, 40],
};

const NOTE: Record<string, string> = {
  submitted: "Claim submitted by the client",
  received: "Handler assigned and checking the papers",
  "sent-to-insurer": "Notification sent to the insurer's claims desk",
  registered: "The insurer registered the claim",
  "surveyor-inspection": "Surveyor inspection booked",
  "repair-order-issued": "Repair order issued to the garage",
  "parts-ordered": "Parts ordered by the garage",
  "in-repair": "The vehicle is being repaired",
  "ready-for-collection": "The vehicle is ready for collection",
  "documents-needed": "Documents still needed from the client",
  "documents-complete": "All documents are in",
  "packet-sent": "Claim packet sent to the insurer's claims desk",
  "insurer-reviewing": "The insurer is reviewing the packet",
  paid: "The insurer paid the claim",
  declined: "Declined; the reason is shared with the client",
  valuation: "Insurer is valuing the vehicle",
  checklist: "Total loss checklist in progress",
  settled: "Total loss settled",
  closed: "Closed",
};

const ACTOR: Partial<Record<MotorClaimState, ClaimActor>> = {
  submitted: "client", registered: "insurer", "repair-order-issued": "insurer",
  "surveyor-inspection": "insurer", "parts-ordered": "garage",
  "in-repair": "garage", "ready-for-collection": "garage",
  "insurer-reviewing": "insurer", paid: "insurer", declined: "insurer",
  valuation: "insurer", settled: "insurer",
};

function pathFor(sc: Scenario): MotorClaimState[] {
  const all = [...COMMON, ...ROUTE_STATES[sc.route]];
  const idx = all.indexOf(sc.state === "declined" ? "paid" : sc.state);
  const upto = all.slice(0, idx + 1);
  // A declined reimbursement ends in "declined" instead of "paid".
  if (sc.state === "declined") upto[upto.length - 1] = "declined";
  return upto;
}

function docs(sc: Scenario, terms: MotorPolicyTerms): ClaimDocumentStatus[] {
  const reached = (st: MotorClaimState): boolean =>
    pathFor(sc).includes(st);
  const mk = (kind: ClaimDocumentKind, present: boolean) =>
    ({ kind, present });
  const base: ClaimDocumentStatus[] = [mk("police-report", true),
    mk("driving-licence", true), mk("registration-card", true)];
  if (sc.route === "reimbursement") {
    const all = reached("documents-complete");
    const some = reached("documents-needed");
    return [...base, mk("tax-invoices", all || some),
      mk("proof-of-payment", all), mk("before-after-photos", all || some),
      mk("iban-certificate", all)];
  }
  if (sc.route === "total-loss") {
    const done = reached("settled");
    const part = reached("checklist");
    return [...base, ...(terms.financeCompany
      ? [mk("finance-clearance-letter", done || part)] : []),
    mk("vehicle-cancellation-certificate", done),
    mk("spare-keys", done || (part && sc.ageHours > 60))];
  }
  return base;
}

function photos(rng: Rng, sc: Scenario, at: string): ClaimPhoto[] {
  // Early claims may still miss a few angles.
  const early = sc.state === "submitted" || sc.state === "received";
  const take = early ? rng.int(3, 5) : 6;
  return PHOTO_ANGLES.slice(0, take).map((angle, i) =>
    ({ angle, takenAt: shiftHours(at, -1).replace(/:\d\d$/, `:${pad(
      10 + i * 2, 2)}`) }));
}

export interface MotorClaimBlock {
  claims: Claim[];
  messages: InsurerMessage[];
}

export function buildMotorClaims(clients: readonly BrokerClient[],
  vehicles: readonly Vehicle[], policies: readonly Policy[],
  terms: readonly MotorPolicyTerms[], garages: readonly Garage[])
  : MotorClaimBlock {
  const rng = seededRng(SEED.claims);
  const byClient = new Map(clients.map((c) => [c.id, c]));
  const byVeh = new Map(vehicles.map((v) => [v.id, v]));
  const termOf = new Map(terms.map((t) => [t.policyId, t]));
  const pool = rng.shuffle(policies.filter((p) =>
    p.kind === "motor_comprehensive" && IN_FORCE.includes(p.status)
    && p.vehicleIds.length === 1 && diffDays(p.start, BROKER_TODAY) >= 75));
  const cashOk = pool.filter((p) => termOf.get(p.id)!.cashSettlementAllowed);
  const take = (sc: Scenario): Policy => {
    const p = (sc.route === "reimbursement" ? cashOk : pool)[0]!;
    for (const a of [pool, cashOk]) {
      const i = a.indexOf(p);
      if (i >= 0) a.splice(i, 1);
    }
    return p;
  };
  const claims: Claim[] = [];
  const messages: InsurerMessage[] = [];
  const msg = (insurerId: string, at: string, subject: string,
    body: string, reference: string | undefined, claimId?: string): void => {
    messages.push({ id: `imsg-${pad(messages.length + 1, 3)}`, insurerId,
      at, subject, body, ...(reference ? { reference } : {}),
      ...(claimId ? { claimId, status: "matched" as const }
        : { status: "to-file" as const }) });
  };

  SCENARIOS.forEach((sc, k) => {
    const n = k + 1;
    const p = take(sc);
    const t = termOf.get(p.id)!;
    const v = byVeh.get(p.vehicleIds[0]!)!;
    const client = byClient.get(p.clientId)!;
    const path = pathFor(sc);
    // Times: the last state is `ageHours` ago; earlier ones go back by
    // each state's gap.
    const times: string[] = new Array(path.length);
    times[path.length - 1] = shiftHours(BROKER_NOW, -sc.ageHours);
    for (let i = path.length - 2; i >= 0; i--) {
      const [lo, hi] = GAP[path[i]!] ?? [10, 20];
      times[i] = shiftHours(times[i + 1]!, -rng.int(lo, hi));
    }
    // The overdue repair-order claim was registered 160 hours ago.
    if (sc.state === "surveyor-inspection") {
      const ri = path.indexOf("registered");
      times[ri] = shiftHours(BROKER_NOW, -160);
      times[ri - 1] = shiftHours(times[ri]!, -12);
      times[ri - 2] = shiftHours(times[ri - 1]!, -10);
      times[ri - 3] = shiftHours(times[ri - 2]!, -3);
    }
    const states = path;
    const stamps = times;
    const history: ClaimStatusEntry[] = states.map((st, i) => ({
      status: st, at: stamps[i]!, by: ACTOR[st] ?? p.handler,
      note: NOTE[st] ?? st }));
    const registeredAt = history.find((h) => h.status === "registered")?.at;
    const ref = registeredAt
      ? `${PREFIX[p.insurerId]}-CLM-${pad(900 + n, 5)}` : undefined;
    const incident = addDays(stamps[0]!.slice(0, 10), -rng.int(0, 2));
    const slip: FaultSlip = pick(rng, ["green", "red", "white", "red"]);
    const atFault = slip === "red";
    const excessApplied = t.excessAppliesWhen === "always" || atFault
      ? t.excessFils : fils(0n);
    const age = 2026 - v.year;
    const detail: MotorClaimDetail = { route: sc.route, vehicleId: v.id,
      ...(ref ? { insurerReference: ref } : {}),
      police: { reportDate: addDays(incident, rng.int(0, 1)),
        reportNo: `DEMO-AR-2026-${pad(4400 + n * 7, 6)}`, plate: v.plate,
        faultSlip: slip },
      photos: photos(rng, sc, stamps[0]!), documents: docs(sc, t),
      atFault, excessAppliedFils: excessApplied };
    if (sc.route === "garage" && registeredAt) {
      const near = garages.filter((g) => g.insurerId === p.insurerId
        && g.emirate === client.emirate && g.agency === (t.repairType
          === "agency")).sort((a, b) => a.distanceKm - b.distanceKm)[0];
      if (near) detail.garageId = near.id;
      detail.recoveryTruck = rng.int(1, 100) <= 30;
    }
    if (states.includes("packet-sent")) {
      detail.packetRef = `PKT-2026-${pad(n, 6)}`;
    }
    let claimed: Fils;
    let settled: Fils | undefined;
    if (sc.route === "total-loss") {
      claimed = p.sumInsuredFils;
      if (states.includes("checklist")) {
        const bps = depreciationFor(t, age);
        const dep = bpsOf(p.sumInsuredFils, bps);
        const pay = fils(p.sumInsuredFils - dep - excessApplied);
        detail.payout = { insuredValueFils: p.sumInsuredFils,
          vehicleAgeYears: age, depreciationBps: bps,
          depreciationFils: dep, excessFils: excessApplied,
          payoutFils: pay };
        if (states.includes("settled")) settled = pay;
      }
    } else {
      claimed = aed(rng.int(10, sc.route === "garage" ? 250 : 150) * 100);
      const done = ["closed", "paid"].includes(sc.state);
      if (done) {
        settled = fils(claimed > excessApplied ? claimed - excessApplied
          : 0n);
      }
    }
    const id = `clm-${pad(n, 3)}`;
    const open = !["closed", "paid", "declined"].includes(sc.state);
    // Confirmed the day after filing, but never after today.
    const confirmed = addDays(stamps[0]!.slice(0, 10), 1);
    const fus: ClaimFollowUp[] = [{ id: `fu-${pad(n, 3)}-1`,
      dueOn: confirmed,
      doneOn: confirmed > BROKER_TODAY ? BROKER_TODAY : confirmed,
      owner: p.handler, note: "Confirm photos and documents received" }];
    if (open) {
      const late = (sc.state === "sent-to-insurer" && sc.ageHours > 48)
        || sc.state === "surveyor-inspection" && sc.ageHours > 100;
      fus.push({ id: `fu-${pad(n, 3)}-2`, dueOn: late
        ? addDays(BROKER_TODAY, -1) : addDays(BROKER_TODAY, rng.int(1, 5)),
      owner: p.handler, note: late
        ? "Polite follow-up sent; call the insurer's claims desk"
        : "Update the client on the insurer's reply" });
    }
    const status = states[states.length - 1]!;
    claims.push({ id, claimNo: `CLM-2026-${pad(n, 4)}`, kind: "motor",
      policyId: p.id, clientId: p.clientId, claimantName: client.name,
      insurerId: p.insurerId, incidentOn: incident,
      filedOn: stamps[0]!.slice(0, 10), claimedFils: claimed,
      ...(settled !== undefined ? { settledFils: settled } : {}), status,
      history, followUps: fus, handler: p.handler,
      summary: `${v.make} ${v.model} ${v.plate}: ${pick(rng, [
        "rear-end collision", "parking scrape", "side impact at a junction",
        "windscreen and bonnet damage"])}; ${aedText(claimed)}`,
      motor: detail });
    // Insurer replies quote the insurer's reference.
    if (ref && registeredAt) {
      const reply = (st: MotorClaimState, subject: string): void => {
        const h = history.find((x) => x.status === st);
        if (!h) return;
        msg(p.insurerId, shiftHours(h.at, 1), subject,
          `Re ${ref}: ${NOTE[st]}.`, ref, id);
      };
      reply("registered", `Claim registered ${ref}`);
      reply("repair-order-issued", `Repair order for ${ref}`);
      reply("insurer-reviewing", `Packet received ${ref}`);
      reply("paid", `Payment advice ${ref}`);
      reply("declined", `Decision on ${ref}`);
      reply("settled", `Total loss settlement ${ref}`);
    }
  });
  // Replies the inbox could not match: unknown or missing reference.
  const claimWithRef = claims.filter((c) => c.motor?.insurerReference);
  [[0, "XXX-CLM-00777", "Reference not found in the book"],
    [1, undefined, "No reference quoted"],
    [2, "NJM-CLM-00000", "Old reference"]].forEach(([i, ref, why]) => {
    const c = claimWithRef[Number(i) * 3]!;
    msg(c.insurerId, shiftHours(BROKER_NOW, -(5 + Number(i) * 7)),
      `Question about a claim (${why})`,
      "Please send the garage invoice for this claim.",
      ref as string | undefined);
  });
  messages.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return { claims, messages: messages.map((m, i) => ({ ...m,
    id: `imsg-${pad(i + 1, 3)}` })) };
}

/** Motor claims past an insurer follow-up target on the demo clock:
 * "sent-to-insurer" longer than the hours to register, or a garage
 * claim not past "surveyor-inspection" longer than the hours to issue
 * a repair order, counted from "registered". */
export function motorClaimsPastTarget(
  claims: readonly Claim[], settings: readonly InsurerClaimSettings[],
  now: string = BROKER_NOW,
): { claimId: string; target: "register" | "repair-order";
  hoursOver: number }[] {
  const out: { claimId: string; target: "register" | "repair-order";
    hoursOver: number }[] = [];
  for (const c of claims) {
    if (c.kind !== "motor" || !c.motor) continue;
    const st = settings.find((x) => x.insurerId === c.insurerId);
    if (!st) continue;
    const at = (s: string) => c.history.find((h) => h.status === s)?.at;
    if (c.status === "sent-to-insurer") {
      const over = hoursBetween(at("sent-to-insurer")!, now)
        - st.hoursToRegister;
      if (over > 0) out.push({ claimId: c.id, target: "register",
        hoursOver: over });
    } else if (c.motor.route === "garage"
      && (c.status === "registered" || c.status === "surveyor-inspection")) {
      const over = hoursBetween(at("registered")!, now)
        - st.hoursToIssueRepairOrder;
      if (over > 0) out.push({ claimId: c.id, target: "repair-order",
        hoursOver: over });
    }
  }
  return out;
}
