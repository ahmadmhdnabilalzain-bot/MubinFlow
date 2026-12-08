import { mulDiv, fils } from "@payroll/engine";
import { quoteToken, type QuoteLine } from "../broker-funnel/link";
import type { BrokerBook, BrokerClient, Policy } from "./source";
import { BROKER_TODAY } from "./source";
import { ANY_AUDIENCE, type CampaignChannel, type CampaignRecord, type Goal,
  type Step } from "./model";
import { buildPeople } from "./people";
import { consentFor, noteFromRecord } from "../broker-compliance/model";

/**
 * Past campaigns of the demo broker, worked out from the book so the
 * story matches it: who was written to comes from the clients, and a
 * "bought" is a client who really took out cover after the day the
 * campaign was sent (premium and commission are those policies' own).
 * The steps in between (opened, started the form, saw quotes) are
 * spread by a fixed hash of the client, so a reload shows the same
 * figures. Pure and deterministic: no clock, no random.
 */
export interface SeedReach { step: Step; premium: number;
  commission: number }

export interface SeededCampaign {
  record: CampaignRecord;
  /** The furthest step each recipient (by key) reached. */
  reach: Record<string, SeedReach>;
}

interface Spec {
  id: string; name: string; goal: Goal; line: QuoteLine;
  channel: CampaignChannel; sentOn: string; body: string;
  /** Share of the eligible clients written to, in percent. */
  share: number;
  /** Percent who open, start the form and see quotes (hash cut-offs). */
  rates: readonly [number, number, number];
  eligible(c: BrokerClient, b: BrokerBook): boolean;
  /** The policy a client took out because of the campaign, if any. */
  bought(c: BrokerClient, b: BrokerBook, on: string): Policy | undefined;
}

const hash = (text: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h % 100;
};

const mine = (b: BrokerBook, id: string): Policy[] =>
  b.policies.filter((p) => p.clientId === id);
const isMotor = (p: Policy): boolean => p.kind.startsWith("motor");
const isMedical = (p: Policy): boolean => p.kind.startsWith("medical");
const after = (on: string) => (p: Policy): boolean => p.start >= on
  && p.start <= BROKER_TODAY && p.status !== "cancelled";

const SPECS: readonly Spec[] = [
  { id: "cmp-s-01", name: "Motor renewal reminder, autumn",
    goal: "renewals", line: "motor", channel: "whatsapp",
    sentOn: "2026-09-14", share: 100, rates: [78, 52, 40],
    body: "Hello {first name}, your motor cover is due for renewal " +
      "soon. See your options here: {link}. For help, ask {handler}.",
    eligible: (c, b) => mine(b, c.id).some((p) => isMotor(p)
      && p.end >= "2026-09-14" && p.end <= "2026-12-31"),
    bought: (c, b, on) => mine(b, c.id).filter(isMotor)
      .find(after(on)) },
  { id: "cmp-s-02", name: "Medical cover for motor clients",
    goal: "cross-sell-medical", line: "health", channel: "email",
    sentOn: "2026-09-21", share: 70, rates: [64, 38, 26],
    body: "Hello {first name}, you already trust us with your car. " +
      "Would you like medical cover with us too? Get quotes: {link}",
    eligible: (c, b) => c.kind === "individual"
      && mine(b, c.id).some(isMotor)
      && !mine(b, c.id).some((p) => isMedical(p) && p.start < "2026-09-21"),
    bought: (c, b, on) => mine(b, c.id).filter(isMedical)
      .find(after(on)) },
  { id: "cmp-s-03", name: "New car, new cover",
    goal: "new-motor", line: "motor", channel: "whatsapp",
    sentOn: "2026-10-05", share: 60, rates: [58, 34, 22],
    body: "Hello {first name}, bought a new car? Get motor quotes in " +
      "minutes: {link}",
    eligible: (c, b) => c.kind === "individual"
      && !mine(b, c.id).some((p) => isMotor(p) && p.start < "2026-10-05"),
    bought: (c, b, on) => mine(b, c.id).filter(isMotor)
      .find(after(on)) },
  { id: "cmp-s-04", name: "Company fleet cover, summer",
    goal: "company-fleet", line: "fleet", channel: "email",
    sentOn: "2026-08-18", share: 100, rates: [60, 36, 24],
    body: "Hello {first name}, does your company run vehicles? Ask " +
      "for fleet quotes: {link}",
    eligible: (c) => c.kind === "company",
    bought: (c, b, on) => mine(b, c.id).filter(isMotor)
      .find(after(on)) },
];

const KIND_LINE = (p: Policy) => p.kind.startsWith("motor") ? "motor"
  : p.kind === "home" ? "home"
  : p.kind === "medical_group" ? "medical_group" : "medical_individual";

export function seededCampaigns(b: BrokerBook): SeededCampaign[] {
  const notes = b.consents.map(noteFromRecord);
  const people = buildPeople({ book: b, leads: [], contacts: [],
    consents: notes });
  return SPECS.map((sp): SeededCampaign => {
    const chosen = b.clients.filter((c) => sp.eligible(c, b)
      && hash(`${sp.id}|${c.id}`) < sp.share);
    const keys = new Set(chosen.map((c) => c.id));
    const pick = people.filter((p) => p.kind === "client"
      && keys.has(p.id));
    const send = pick.filter((p) => p.consent !== "withdrawn");
    const reach: Record<string, SeedReach> = {};
    for (const p of send) {
      const c = b.clients.find((x) => x.id === p.id)!;
      const win = sp.bought(c, b, sp.sentOn);
      const h = hash(`${sp.id}|${p.id}|step`);
      const [o, s, q] = sp.rates;
      if (win !== undefined) {
        const ins = b.insurers.find((i) => i.id === win.insurerId);
        const bps = ins?.commissionBps[KIND_LINE(win)] ?? 0n;
        reach[p.key] = { step: "bought", premium: Number(win.premiumFils),
          commission: Number(mulDiv(fils(win.premiumFils), bps, 10000n,
            "HALF_EVEN")) };
      } else {
        reach[p.key] = { premium: 0, commission: 0,
          step: h < q ? "quotes" : h < s ? "started" : h < o ? "opened"
            : "sent" };
      }
    }
    const record: CampaignRecord = { id: sp.id, name: sp.name,
      goal: sp.goal, line: sp.line, channel: sp.channel, body: sp.body,
      sentOn: sp.sentOn, by: "seed",
      filter: { ...ANY_AUDIENCE, kinds: ["client"],
        who: sp.goal === "company-fleet" ? "companies" : "any" },
      withdrawn: pick.length - send.length,
      recipients: send.map((p) => ({ key: p.key, id: p.id, kind: p.kind,
        name: p.name, token: quoteToken({ leadId: p.id,
          campaignId: sp.id, line: sp.line }) })) };
    return { record, reach };
  });
}
