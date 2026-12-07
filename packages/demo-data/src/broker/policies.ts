import { fils, mulDiv, type Fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { addDays, addYears, ageOn, diffDays } from "./dates";
import { GROUP_PLANS, groupStart } from "./members";
import {
  medicalPremium, motorComprehensive, motorThirdParty, roundAed,
} from "./rating-calc";
import type {
  BrokerClient, BrokerRatingFacts, Endorsement, GroupMember, Household,
  MedicalPlan, MotorRating, Policy, PolicyKind, Vehicle,
} from "./types";
import { BROKER_TODAY } from "./types";
import { aed, pad, pick, pickWeighted, SEED, sum, vatOf } from "./util";

/**
 * Policies and endorsements. Each policy is worked out from the rating
 * facts, then given an end date so that the next 90 days hold renewals
 * at exactly 45, 30 and 15 days, some policies have lapsed, some are
 * cancelled and some have a prior (renewed) term.
 */

interface Spec {
  key: string;
  clientId: string;
  kind: PolicyKind;
  insurerId: string;
  planName: string;
  medicalPlanId?: string;
  sumInsured: Fils;
  limits: string;
  premium: Fils;
  vehicleIds: string[];
  covered: string[];
}

const PFX: Record<string, string> = { "ins-najma": "NJM",
  "ins-wahat": "WHT", "ins-sadaf": "SDF", "ins-ofuq": "OFQ",
  "ins-hayat": "HYT", "ins-mizan": "MZN" };

/** The offsets (days from today to the last day of cover) that must
 * exist: four renewals each at 45, 30 and 15 days. */
const FIXED_OFFSETS = [45, 45, 45, 45, 30, 30, 30, 30, 15, 15, 15, 15];
export const LAPSED_COUNT = 8;
export const CANCELLED_COUNT = 5;
const PRIOR_TERM_COUNT = 22;

const motorLimits = (r: MotorRating, comp: boolean): string =>
  comp ? `Comprehensive; excess AED ${Number(r.excessFils / 100n)}`
    : "Third party liability only";
const planLimits = (p: MedicalPlan): string =>
  `${p.name}; co-pay ${p.coPayPct}%; ${p.networkTier} network`;

export interface PolicyBlock {
  policies: Policy[];
  endorsements: Endorsement[];
}

export interface PolicyInput {
  clients: readonly BrokerClient[];
  households: readonly Household[];
  vehicles: readonly Vehicle[];
  members: readonly GroupMember[];
  rating: BrokerRatingFacts;
}

function motorSpecs(inp: PolicyInput, rng: Rng): Spec[] {
  const byId = new Map(inp.clients.map((c) => [c.id, c]));
  const out: Spec[] = [];
  const rate = (id: string): MotorRating =>
    inp.rating.motor.find((m) => m.insurerId === id)!;
  const motorPick = (): string => pickWeighted(rng, [
    ["ins-najma", 24], ["ins-wahat", 18], ["ins-sadaf", 18],
    ["ins-ofuq", 22], ["ins-mizan", 18]] as const);
  // Fleets: one comprehensive policy each; the last two Harbour vans
  // are added by endorsement, so the base premium leaves them out.
  const fleets: [string, string, number][] = [
    ["flt-harbour", "ins-najma", 2], ["flt-dunes", "ins-ofuq", 0]];
  for (const [fid, ins, later] of fleets) {
    const vs = inp.vehicles.filter((v) => v.fleetId === fid);
    const base = vs.slice(0, vs.length - later);
    const r = rate(ins);
    out.push({ key: `mf-${fid}`, clientId: vs[0]!.ownerId,
      kind: "motor_comprehensive", insurerId: ins,
      planName: "Fleet comprehensive",
      sumInsured: fils(vs.reduce((s, v) => s + v.valueFils, 0n)),
      limits: motorLimits(r, true) + "; fleet of " + vs.length,
      premium: sum(base.map((v) => motorComprehensive(r, v.class,
        v.valueFils, 38, 3))),
      vehicleIds: vs.map((v) => v.id), covered: [] });
  }
  for (const v of inp.vehicles.filter((x) => !x.fleetId)) {
    if (rng.int(1, 100) > 94) continue;
    const owner = byId.get(v.ownerId)!;
    const ins = motorPick();
    const r = rate(ins);
    const comp = rng.int(1, 100) <= 78;
    const age = owner.dob ? ageOn(owner.dob, BROKER_TODAY) : 38;
    const ncd = rng.int(0, 6);
    out.push({ key: `m-${v.id}`, clientId: v.ownerId,
      kind: comp ? "motor_comprehensive" : "motor_third_party",
      insurerId: ins,
      planName: comp ? "Comprehensive" : "Third party",
      sumInsured: comp ? v.valueFils : fils(0n),
      limits: motorLimits(r, comp),
      premium: comp ? motorComprehensive(r, v.class, v.valueFils, age, ncd)
        : motorThirdParty(r, v.class),
      vehicleIds: [v.id], covered: [] });
  }
  return out;
}

function medicalSpecs(inp: PolicyInput, rng: Rng): Spec[] {
  const out: Spec[] = [];
  const planFor = (c: BrokerClient): MedicalPlan => {
    const ins = pickWeighted(rng, [["ins-najma", 20], ["ins-wahat", 16],
      ["ins-sadaf", 20], ["ins-ofuq", 14], ["ins-hayat", 22]] as const);
    const level = pickWeighted(rng,
      [["basic", 35], ["enhanced", 45], ["premier", 20]] as const);
    const plans = inp.rating.medical.filter((p) => p.insurerId === ins
      && p.emirates.includes(c.emirate));
    return plans.find((p) => p.id.endsWith(level)) ?? plans[0]!;
  };
  const mk = (key: string, c: BrokerClient, kind: PolicyKind,
    people: BrokerClient[]): void => {
    const plan = planFor(c);
    out.push({ key, clientId: c.id, kind, insurerId: plan.insurerId,
      planName: plan.name, medicalPlanId: plan.id,
      sumInsured: plan.annualLimitFils, limits: planLimits(plan),
      premium: sum(people.map((p) => medicalPremium(plan,
        ageOn(p.dob!, BROKER_TODAY)))), vehicleIds: [],
      covered: people.map((p) => p.id) });
  };
  const byId = new Map(inp.clients.map((c) => [c.id, c]));
  for (const h of inp.households) {
    if (rng.int(1, 100) > 78) continue;
    const head = byId.get(h.headId)!;
    const people = [head, ...(h.spouseId ? [byId.get(h.spouseId)!] : []),
      ...h.childIds.map((id) => byId.get(id)!)];
    mk(`h-${h.id}`, head, people.length > 1 ? "medical_family"
      : "medical_individual", people);
  }
  for (const c of inp.clients.filter((x) => x.segment === "individual")) {
    if (rng.int(1, 100) <= 60) mk(`i-${c.id}`, c, "medical_individual", [c]);
  }
  return out;
}

/** Spread end dates over the specs (shuffled), see the file header. */
function offsetsFor(n: number, rng: Rng): number[] {
  const out: number[] = [...FIXED_OFFSETS];
  for (let i = 0; i < LAPSED_COUNT; i++) out.push(-rng.int(1, 45));
  for (let i = 0; i < CANCELLED_COUNT; i++) out.push(rng.int(120, 300));
  while (out.length < n) {
    const r = rng.int(1, 100);
    out.push(r <= 30 ? rng.int(1, 90) : r <= 65 ? rng.int(338, 364)
      : rng.int(91, 336));
  }
  return out;
}

export function buildPolicies(inp: PolicyInput): PolicyBlock {
  const rng = seededRng(SEED.policies);
  const specs = rng.shuffle([...motorSpecs(inp, rng),
    ...medicalSpecs(inp, rng)]);
  const fleetSpecs = specs.filter((s) => s.key.startsWith("mf-"));
  const rest = specs.filter((s) => !s.key.startsWith("mf-"));
  const offs = offsetsFor(rest.length, rng);
  const policies: Policy[] = [];
  let seq = 0;
  const staffOf = (clientId: string) => {
    const c = inp.clients.find((x) => x.id === clientId)!;
    return { producer: c.producer, handler: c.handler };
  };
  const make = (id: string, s: Spec, end: string, status: Policy["status"],
    extra: Partial<Policy> = {}): Policy => {
    const start = addDays(addYears(end, -1), 1);
    const vat = vatOf(s.premium);
    seq++;
    return { id, policyNo: `${PFX[s.insurerId]}-${start.slice(0, 4)}-${
      pad(seq, 5)}${s.kind.startsWith("motor") ? "M" : "H"}`,
      clientId: s.clientId, kind: s.kind, insurerId: s.insurerId,
      planName: s.planName,
      ...(s.medicalPlanId ? { medicalPlanId: s.medicalPlanId } : {}),
      status, start, end, sumInsuredFils: s.sumInsured, limits: s.limits,
      premiumFils: s.premium, vatFils: vat,
      totalFils: fils(s.premium + vat), vehicleIds: s.vehicleIds,
      coveredClientIds: s.covered, memberIds: [], ...staffOf(s.clientId),
      issuedOn: addDays(start, -rng.int(0, 4)), ...extra };
  };

  // Group medical (one per company with a plan).
  for (const g of GROUP_PLANS) {
    const plan = inp.rating.medical.find((p) => p.id === g.planId)!;
    const mem = inp.members.filter((m) => m.policyId === g.policyId);
    const base = mem.filter((m) => m.movement !== "joiner");
    const premium = sum(base.map((m) => m.annualPremiumFils));
    const end = addDays(BROKER_TODAY, g.endOffsetDays);
    const spec: Spec = { key: g.policyId, clientId: g.companyId,
      kind: "medical_group", insurerId: g.insurerId, planName: plan.name,
      medicalPlanId: plan.id, sumInsured: plan.annualLimitFils,
      limits: planLimits(plan) + `; ${mem.length} members`, premium,
      vehicleIds: [], covered: [] };
    policies.push(make(g.policyId, spec, end, "live",
      { memberIds: mem.map((m) => m.id), start: groupStart(g) }));
  }
  fleetSpecs.forEach((s, i) => {
    policies.push(make(`pol-mf-${pad(i + 1, 2)}`, s,
      addDays(BROKER_TODAY, i === 0 ? 22 : 60), "live"));
  });
  rest.forEach((s, i) => {
    const off = offs[i]!;
    const id = `pol-${pad(i + 1, 3)}`;
    const end = addDays(BROKER_TODAY, off);
    if (off < 0) policies.push(make(id, s, end, "lapsed"));
    else if (i >= FIXED_OFFSETS.length + LAPSED_COUNT
      && i < FIXED_OFFSETS.length + LAPSED_COUNT + CANCELLED_COUNT) {
      // The first two cancellations fall in October, so the October
      // statement carries their clawbacks.
      const k = i - FIXED_OFFSETS.length - LAPSED_COUNT;
      policies.push(make(id, s, end, "cancelled", {
        cancelledOn: k < 2 ? addDays("2026-10-06", k * 9)
          : addDays(BROKER_TODAY, -rng.int(40, 90)),
        cancelReason: pick(rng, ["Vehicle sold", "Client left the country",
          "Moved to another cover", "Cover no longer needed"]) }));
    } else policies.push(make(id, s, end, "live"));
  });

  // Prior terms for some live policies: the renewed policy keeps a
  // link both ways. Prior premium is a little lower.
  const live = policies.filter((p) => p.status === "live"
    && p.kind !== "medical_group");
  const picks = rng.shuffle(live).slice(0, PRIOR_TERM_COUNT);
  for (const cur of picks) {
    const factor = BigInt(rng.int(9200, 9900));
    const premium = roundAed(mulDiv(cur.premiumFils, factor, 10000n,
      "HALF_UP"));
    const priorEnd = addDays(cur.start, -1);
    const prior = make(`${cur.id}-prev`, {
      key: cur.id, clientId: cur.clientId, kind: cur.kind,
      insurerId: cur.insurerId, planName: cur.planName,
      sumInsured: cur.sumInsuredFils, limits: cur.limits, premium,
      vehicleIds: [...cur.vehicleIds], covered: [...cur.coveredClientIds],
      ...(cur.medicalPlanId ? { medicalPlanId: cur.medicalPlanId } : {}) },
      priorEnd, "renewed", { renewedByPolicyId: cur.id });
    cur.renewsPolicyId = prior.id;
    policies.push(prior);
  }
  const endorsements = buildEndorsements(inp, policies);
  // In force and ending within 45 days: renewal-due.
  for (const p of policies) {
    if (p.status === "live" && diffDays(BROKER_TODAY, p.end) <= 45) {
      p.status = "renewal-due";
    }
  }
  return { policies, endorsements };
}

function buildEndorsements(inp: PolicyInput, policies: readonly Policy[])
  : Endorsement[] {
  const out: Endorsement[] = [];
  const add = (p: Policy, kind: Endorsement["kind"], effectiveOn: string,
    subjectId: string, description: string, annual: Fils,
    requestedOn: string): void => {
    const termDays = diffDays(p.start, p.end) + 1;
    const daysRemaining = diffDays(effectiveOn, p.end) + 1;
    const age = diffDays(requestedOn, BROKER_TODAY);
    const status: Endorsement["status"] = age > 14 ? "applied"
      : age > 10 ? (annual < 0n ? "credited" : "invoiced")
        : age > 6 ? "confirmed" : age > 2 ? "sent-to-insurer"
          : "requested";
    out.push({ id: `end-${pad(out.length + 1, 3)}`, policyId: p.id, kind,
      effectiveOn, subjectId, description, annualDeltaFils: annual,
      daysRemaining, termDays,
      proRataFils: mulDiv(annual, BigInt(daysRemaining), BigInt(termDays),
        "HALF_UP"), status, requestedOn });
  };
  for (const m of inp.members) {
    if (!m.movement) continue;
    const p = policies.find((x) => x.id === m.policyId)!;
    if (m.movement === "joiner") {
      const newborn = m.dob >= "2026-01-01";
      add(p, newborn ? "newborn" : "addition", m.joinedOn, m.id,
        `${newborn ? "Newborn" : "Joiner"}: ${m.name}`,
        m.annualPremiumFils, m.joinedOn);
    } else {
      add(p, "deletion", m.leftOn!, m.id, `Leaver: ${m.name}`,
        fils(-m.annualPremiumFils), m.leftOn!);
    }
  }
  const fleet = policies.find((p) => p.id === "pol-mf-01");
  const harbour = inp.vehicles.filter((v) => v.fleetId === "flt-harbour");
  const r = inp.rating.motor.find((m) => m.insurerId === "ins-najma")!;
  harbour.slice(-2).forEach((v, i) => {
    const day = i === 0 ? "2026-09-15" : "2026-10-08";
    add(fleet!, "addition", day, v.id,
      `Vehicle added: ${v.make} ${v.model} ${v.plate}`,
      motorComprehensive(r, v.class, v.valueFils, 38, 3), day);
  });
  const motor = policies.filter((p) => p.kind === "motor_comprehensive"
    && p.status === "live" && p.vehicleIds.length === 1
    && !p.id.endsWith("-prev"));
  const changes: [string, number][] = [["2026-10-05", 420],
    ["2026-10-19", -260], ["2026-09-24", 150]];
  changes.forEach(([day, dirhams], i) => {
    const p = motor[i * 3]!;
    add(p, "vehicle_change", day, p.vehicleIds[0]!, "Vehicle changed",
      aed(dirhams), day);
  });
  return out;
}
