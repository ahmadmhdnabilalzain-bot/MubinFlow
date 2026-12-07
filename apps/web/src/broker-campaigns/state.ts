import type { DemoState } from "../demo/state";
import type { Channel } from "./source";
import { BROKER_TODAY } from "./source";
import type { CampaignChannel, CampaignEvent, CampaignRecord,
  FollowUp } from "./model";

/**
 * What the broker did with campaigns in this session (module
 * `broker-campaigns`). Append-only: a sent campaign is a record, the
 * journey's reports are events, and a follow-up is a task. Nothing is
 * really sent: every send is simulated and logged on the person's
 * messages as "Demo: nothing was sent".
 */
export interface CampaignsSlice {
  brokerCampaigns: CampaignRecord[];
  brokerCampaignEvents: CampaignEvent[];
  brokerFollowUps: FollowUp[];
}

export type CampaignsAction =
  | { type: "broker-campaign-send";
    campaign: Omit<CampaignRecord, "id">;
    /** The message each person gets, in the same order as recipients. */
    messages: readonly string[] }
  | { type: "broker-campaign-event";
    event: Omit<CampaignEvent, "id"> }
  | { type: "broker-campaign-followup"; campaignId: string; on: string;
    people: readonly { key: string; name: string; assignee: string }[] }
  | { type: "broker-campaign-followup-done"; id: string };

export const CAMPAIGNS_INITIAL: CampaignsSlice = {
  brokerCampaigns: [], brokerCampaignEvents: [], brokerFollowUps: [],
};

export const CAMPAIGN_TYPES = {
  "broker-campaign-send": true, "broker-campaign-event": true,
  "broker-campaign-followup": true, "broker-campaign-followup-done": true,
} as const;

const pad = (n: number, w: number): string => String(n).padStart(w, "0");

/** The id the next campaign gets: its position, so ids never repeat. */
export const nextCampaignId = (s: { brokerCampaigns: readonly unknown[] })
  : string => `cmp-${pad(s.brokerCampaigns.length + 1, 4)}`;

const WIRE: Record<CampaignChannel, Channel> = {
  whatsapp: "whatsapp", email: "email", sms: "sms",
};

export function reduceCampaigns(s: DemoState, a: CampaignsAction)
  : DemoState {
  switch (a.type) {
    case "broker-campaign-send": {
      const c = a.campaign;
      if (c.recipients.length === 0
        || a.messages.length !== c.recipients.length) return s;
      const id = nextCampaignId(s);
      // Each person's messages show it: the same list the client
      // conversation reads (module broker-comms), marked simulated.
      const at = `${BROKER_TODAY}T10:00`;
      const base = s.brokerSent.length;
      const sent = c.recipients.map((r, i) => ({
        id: `bc-${pad(base + i + 1, 4)}`, clientId: r.id,
        channel: WIRE[c.channel], at, by: s.role, template: "free" as const,
        body: a.messages[i] ?? "", consent: false, recorded: false }));
      return { ...s, brokerSent: [...s.brokerSent, ...sent],
        brokerCampaigns: [...s.brokerCampaigns, { ...c, id,
          by: s.role }] };
    }
    case "broker-campaign-event": {
      const id = `cev-${pad(s.brokerCampaignEvents.length + 1, 5)}`;
      return { ...s, brokerCampaignEvents: [...s.brokerCampaignEvents,
        { ...a.event, id }] };
    }
    case "broker-campaign-followup": {
      const have = new Set(s.brokerFollowUps.map((f) =>
        `${f.campaignId}|${f.personKey}`));
      const add = a.people.filter((p) =>
        !have.has(`${a.campaignId}|${p.key}`));
      if (add.length === 0) return s;
      const n = s.brokerFollowUps.length;
      return { ...s, brokerFollowUps: [...s.brokerFollowUps,
        ...add.map((p, i): FollowUp => ({ id: `cfu-${pad(n + i + 1, 4)}`,
          campaignId: a.campaignId, personKey: p.key, name: p.name,
          assignee: p.assignee, on: a.on, done: false }))] };
    }
    case "broker-campaign-followup-done":
      return { ...s, brokerFollowUps: s.brokerFollowUps.map((f) =>
        f.id === a.id ? { ...f, done: true } : f) };
  }
}
