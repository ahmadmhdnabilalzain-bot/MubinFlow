import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { campaignsAudit } from "./audit";
import {
  CAMPAIGN_TYPES, CAMPAIGNS_INITIAL, reduceCampaigns,
  type CampaignsAction, type CampaignsSlice,
} from "./state";
import { campaignTasks } from "./tasks";

declare module "../demo/state" {
  interface DemoState extends CampaignsSlice {}
  interface ActionMap { brokerCampaigns: CampaignsAction }
  interface SectionMap { "broker-campaigns": true }
}

/**
 * Broker campaigns (broker edition): message leads, contacts and
 * clients with a link to get quotes online, and see what each campaign
 * brought in. Every send is simulated and says so. On for the broker
 * sector only: `sectors` keeps it off for the bank, the insurer and
 * the SME demos.
 */
export default defineModule({
  id: "broker-campaigns",
  title: "Broker campaigns",
  sectors: ["broker"],
  sections: ["broker-campaigns"],
  slices: () => [
    slice<CampaignsAction>({ id: "broker-campaigns",
      initial: CAMPAIGNS_INITIAL, types: CAMPAIGN_TYPES,
      reduce: reduceCampaigns }),
  ],
  areas: () => [{ group: "broker-campaigns", areas: AREAS }],
  audit: () => [audit<CampaignsAction>(CAMPAIGN_TYPES, (a, c) =>
    campaignsAudit(a, c))],
  tasks: () => [{ id: "broker-campaigns", provide: campaignTasks }],
});
