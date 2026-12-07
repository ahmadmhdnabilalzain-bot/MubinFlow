import { fils, type Fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { FIRST_F, FIRST_M, LAST } from "./clients";
import { addDays, ageOn } from "./dates";
import { MOTOR_INSURER_IDS } from "./reference";
import type { PersonNames } from "./names";
import {
  medicalPremium, motorComprehensive,
} from "./rating-calc";
import type {
  BrokerBook, BrokerClient, BrokerStage, Channel, LeadFacts, LeadSource,
  MedicalPlan, Opportunity, Quote, QuoteOption, Vehicle, VehicleClass,
} from "./types";
import { BROKER_TODAY } from "./types";
import {
  aed, aedText, pad, pick, pickWeighted, SEED, vatOf,
} from "./util";

/** Opportunities and quotes across the six broker stages. */

export const STAGE_PLAN: readonly [BrokerStage, number][] = [
  ["lead_intake", 9], ["risk_assessment", 8], ["insurer_submission", 6],
  ["quote_comparison", 8], ["binding", 5], ["issued", 6]];

const SOURCES: readonly (readonly [LeadSource, number])[] = [
  ["referral", 26], ["website", 24], ["campaign", 14], ["partner", 14],
  ["walk_in", 8], ["renewal_inbound", 8], ["cold_call", 6]];

type Input = Pick<BrokerBook, "clients" | "vehicles" | "rating"
  | "policies"> & { names: PersonNames };

/** A prospect with no client record: a name no one else in the book has. */
function prospectName(inp: Input, rng: Rng): string {
  const first = pick(rng, [...FIRST_F, ...FIRST_M]);
  const last = pick(rng, LAST);
  return inp.names.claim(first, last,
    FIRST_F.includes(first) ? "female" : "male").name;
}

function facts(rng: Rng, existing: boolean, company: boolean, risks: number,
  source: LeadSource): LeadFacts {
  const known = rng.int(1, 100) <= 60;
  return { source, firstResponseHours: rng.int(0, 30),
    contactAttempts: rng.int(1, 6), hasRenewalDate: known,
    ...(known ? { daysToCurrentExpiry: rng.int(5, 120) } : {}),
    existingClient: existing, documentsShared: rng.int(0, 4),
    budgetSignal: pickWeighted(rng,
      [["none", 40], ["stated", 40], ["firm", 20]] as const),
    isCompany: company, riskCount: risks };
}

function motorOptions(inp: Input, rng: Rng, cls: VehicleClass,
  value: Fils, age: number): QuoteOption[] {
  const ncd = rng.int(0, 5);
  const all = MOTOR_INSURER_IDS.map((id) => {
    const r = inp.rating.motor.find((m) => m.insurerId === id)!;
    return { id, r, p: motorComprehensive(r, cls, value, age, ncd) };
  }).sort((a, b) => (a.p < b.p ? -1 : a.p > b.p ? 1 : 0)).slice(0, 3);
  const rec = rng.int(0, 2);
  return all.map((x, i) => ({ insurerId: x.id, planName: "Comprehensive",
    premiumFils: x.p, recommended: i === rec,
    terms: `Excess ${aedText(x.r.excessFils)}` }));
}

function medicalOptions(inp: Input, rng: Rng, ages: number[],
  emirate: BrokerClient["emirate"]): QuoteOption[] {
  const plans = inp.rating.medical.filter((p) => p.emirates
    .includes(emirate));
  const chosen: MedicalPlan[] = [];
  // Essential plans are not offered in Abu Dhabi: use a second
  // Enhanced plan from another insurer instead.
  for (const level of ["basic", "enhanced", "premier"]) {
    let pool = plans.filter((p) => p.id.endsWith(level)
      && !chosen.includes(p));
    if (pool.length === 0) {
      pool = plans.filter((p) => p.id.endsWith("enhanced")
        && !chosen.some((c) => c.insurerId === p.insurerId));
    }
    chosen.push(pick(rng, pool));
  }
  const rec = rng.int(0, 2);
  return chosen.map((p, i) => ({ insurerId: p.insurerId,
    planName: p.name, recommended: i === rec,
    premiumFils: fils(ages.reduce(
      (s, a) => s + medicalPremium(p, a), 0n)),
    terms: `Co-pay ${p.coPayPct}%; limit ${aedText(p.annualLimitFils)}` }));
}

export interface PipelineBlock {
  opportunities: Opportunity[];
  quotes: Quote[];
}

export function buildPipeline(inp: Input): PipelineBlock {
  const rng = seededRng(SEED.pipeline);
  const opportunities: Opportunity[] = [];
  const quotes: Quote[] = [];
  const people = inp.clients.filter((c) => c.kind === "individual");
  const companies = inp.clients.filter((c) => c.kind === "company");
  let k = 0;
  const stages = STAGE_PLAN.flatMap(([s, n]) => Array(n).fill(s) as
    BrokerStage[]);
  for (const stage of stages) {
    k++;
    const line = rng.int(1, 100) <= 55 ? "motor" as const
      : "medical" as const;
    // Later stages are existing clients so chats and quotes can link.
    const later = stage === "binding" || stage === "issued"
      || stage === "quote_comparison";
    const existing = later || rng.int(1, 100) <= 45;
    const useCompany = line === "medical" && rng.int(1, 100) <= 30;
    const client = existing
      ? (useCompany ? pick(rng, companies) : pick(rng, people)) : undefined;
    const prospect = client?.name ?? prospectName(inp, rng);
    const emirate = client?.emirate ?? pick(rng,
      ["Dubai", "Abu Dhabi", "Sharjah"] as const);
    const source = pickWeighted(rng, SOURCES);
    const created = addDays(BROKER_TODAY, -rng.int(4, 70));
    const since = addDays(created, rng.int(0, 20) > 18 ? 0
      : Math.min(rng.int(1, 25), 60));
    const stageSince = since > BROKER_TODAY ? BROKER_TODAY : since;
    const bumped = addDays(stageSince, rng.int(0, 3));
    const lastActivity = bumped > BROKER_TODAY ? BROKER_TODAY : bumped;
    let expected: Fils;
    let options: QuoteOption[] = [];
    let risks = 1;
    if (line === "motor") {
      const ownVeh: Vehicle | undefined = client ? inp.vehicles.find(
        (v) => v.ownerId === client.id) : undefined;
      const cls = ownVeh?.class ?? pick(rng,
        ["saloon", "suv", "saloon", "luxury", "pickup"] as const);
      const value = ownVeh?.valueFils ?? aed(rng.int(40, 180) * 1000);
      const age = client?.dob ? ageOn(client.dob, BROKER_TODAY)
        : rng.int(24, 55);
      options = motorOptions(inp, rng, cls, value, age);
      expected = options.find((o) => o.recommended)!.premiumFils;
    } else {
      const n = useCompany ? rng.int(8, 25) : rng.int(1, 4);
      risks = n;
      const ages = Array.from({ length: n }, () => rng.int(2, 58));
      options = medicalOptions(inp, rng, ages, emirate);
      expected = options.find((o) => o.recommended)!.premiumFils;
    }
    const id = `opp-${pad(k, 3)}`;
    const quoteIds: string[] = [];
    if (stage === "quote_comparison" || stage === "binding"
      || stage === "issued") {
      const versions = k % 7 === 0 ? 2 : 1;
      for (let v = 1; v <= versions; v++) {
        const qid = `qt-${pad(quotes.length + 1, 3)}`;
        quoteIds.push(qid);
        const rec = options.find((o) => o.recommended)!;
        const fee = rng.int(0, 1) === 1 ? aed(100) : fils(0n);
        const sub = fils(rec.premiumFils + fee);
        const vat = vatOf(sub);
        const final = v === versions;
        const accepted = final && (stage === "binding"
          || stage === "issued");
        const sharedDay = addDays(stageSince, v - 1);
        // Binding quotes are shared and accepted in a WhatsApp chat.
        const via: Channel = stage === "binding" ? "whatsapp"
          : pick(rng, ["whatsapp", "email"] as const);
        const shareDay = sharedDay > BROKER_TODAY ? BROKER_TODAY
          : sharedDay;
        const hour = rng.int(0, 7);
        const minute = pad(rng.int(0, 59), 2);
        // Today's shares land before the demo clock (10:00).
        const sharedAt = shareDay === BROKER_TODAY
          ? `${shareDay}T0${8 + (hour % 2)}:${minute}`
          : `${shareDay}T1${hour}:${minute}`;
        const acceptedTime = shareDay === BROKER_TODAY ? "09:59" : "18:05";
        const q: Quote = { id: qid, opportunityId: id, version: v,
          status: accepted ? "accepted"
            : !final || addDays(sharedDay, 14) < BROKER_TODAY ? "expired"
              : "shared",
          createdOn: stageSince > BROKER_TODAY ? BROKER_TODAY : stageSince,
          validUntil: addDays(sharedDay, 14), options,
          brokerFeeFils: fee, subtotalFils: sub, vatFils: vat,
          totalFils: fils(sub + vat), sharedAt, sharedVia: via,
          ...(accepted ? { acceptedAt: `${shareDay}T${acceptedTime}`,
            acceptedVia: via, acceptedInsurerId: rec.insurerId } : {}) };
        quotes.push(q);
      }
    }
    opportunities.push({ id, ...(client ? { clientId: client.id } : {}),
      prospectName: prospect, line, stage, stageSince, createdOn: created,
      lastActivityOn: lastActivity,
      owner: client?.producer ?? pick(rng, ["PR-01", "PR-02", "PR-03"] as
        const), expectedPremiumFils: expected,
      facts: facts(rng, existing, useCompany, risks, source),
      quoteIds, note: `${line === "motor" ? "Motor" : "Medical"} cover for ${
        prospect}` });
  }
  return { opportunities, quotes };
}
