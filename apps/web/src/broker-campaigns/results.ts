import { fils, type Fils } from "@payroll/engine";
import type { CampaignEvent, CampaignRecord, Recipient, Step } from "./model";
import { STEPS } from "./model";
import type { QuoteLine } from "../broker-funnel/link";
import type { SeedReach } from "./seeded";

/**
 * A campaign's results: how many people got to each step, who they
 * are, and the premium and expected commission of the sales that came
 * from it. A step counts everyone who got that far (a person who
 * bought also opened, started and saw quotes). Pure.
 */
export interface Funnel {
  counts: Record<Step, number>;
  people: Record<Step, Recipient[]>;
  premium: Fils;
  commission: Fils;
}

const RANK: Record<Step, number> = { sent: 0, opened: 1, started: 2,
  quotes: 3, bought: 4 };

/** The furthest step each recipient reached, from seed or events. */
export function reachOf(c: CampaignRecord,
  events: readonly CampaignEvent[],
  seed: Readonly<Record<string, SeedReach>> | undefined)
  : Map<string, SeedReach> {
  const out = new Map<string, SeedReach>();
  for (const r of c.recipients) {
    out.set(r.key, seed?.[r.key] ?? { step: "sent", premium: 0,
      commission: 0 });
  }
  const byId = new Map(c.recipients.map((r) => [r.id, r.key]));
  for (const e of events) {
    if (e.campaignId !== c.id) continue;
    const key = byId.get(e.leadId);
    const was = key === undefined ? undefined : out.get(key);
    if (key === undefined || was === undefined) continue;
    if (RANK[e.step] < RANK[was.step]) continue;
    out.set(key, e.step === "bought"
      ? { step: "bought", premium: e.premiumFils,
        commission: e.commissionFils }
      : { step: e.step, premium: was.premium, commission: was.commission });
  }
  return out;
}

export function funnelOf(c: CampaignRecord,
  events: readonly CampaignEvent[],
  seed?: Readonly<Record<string, SeedReach>>): Funnel {
  const reach = reachOf(c, events, seed);
  const people = Object.fromEntries(STEPS.map((s) =>
    [s, [] as Recipient[]])) as Record<Step, Recipient[]>;
  let premium = 0;
  let commission = 0;
  for (const r of c.recipients) {
    const x = reach.get(r.key);
    if (x === undefined) continue;
    for (const s of STEPS) if (RANK[s] <= RANK[x.step]) people[s].push(r);
    premium += x.premium;
    commission += x.commission;
  }
  const counts = Object.fromEntries(STEPS.map((s) =>
    [s, people[s].length])) as Record<Step, number>;
  return { counts, people, premium: fils(BigInt(premium)),
    commission: fils(BigInt(commission)) };
}

/** Recipients who started the form (or saw quotes) but did not buy. */
export const startedNotBought = (f: Funnel): Recipient[] => {
  const bought = new Set(f.people.bought.map((r) => r.key));
  return f.people.started.filter((r) => !bought.has(r.key));
};

/** Percent of `part` in `whole`, whole number, 0 when there is none. */
export const pct = (part: number, whole: number): number =>
  whole === 0 ? 0 : Math.round((part * 100) / whole);

/** The steps a quote journey reached, as campaign events: a journey
 * that began from a campaign link opened it; past the first form it
 * started; at the quotes it saw them; paid, it bought. Nothing else is
 * counted, so a campaign shows only what the journey really did. */
export interface JourneyLike {
  id: string; campaignId: string | null; leadId: string | null;
  step: string; status: string; netFils: number;
  paidOn: string | null; startedOn: string;
}

const AFTER_FORM = ["car", "quotes", "pay", "done"];

export function eventsOfJourneys(js: readonly JourneyLike[],
  commissionOf: (j: JourneyLike) => number, line: QuoteLine)
  : CampaignEvent[] {
  const out: CampaignEvent[] = [];
  for (const j of js) {
    if (j.campaignId === null || j.leadId === null) continue;
    const base = { campaignId: j.campaignId, leadId: j.leadId, line,
      at: `${j.paidOn ?? j.startedOn}T10:00`, premiumFils: 0,
      commissionFils: 0 };
    const add = (step: CampaignEvent["step"], more = {}): void => {
      out.push({ ...base, id: `jr-${j.id}-${step}`, step, ...more });
    };
    add("opened");
    if (AFTER_FORM.includes(j.step) || j.status === "paid") add("started");
    if (["quotes", "pay", "done"].includes(j.step)) add("quotes");
    if (j.status === "paid") {
      add("bought", { premiumFils: j.netFils,
        commissionFils: commissionOf(j) });
    }
  }
  return out;
}
