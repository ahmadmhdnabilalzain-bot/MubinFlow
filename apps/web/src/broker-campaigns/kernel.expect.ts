/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-campaigns.list",
  ],
  sections: [
    "broker-campaigns",
  ],
  itemKinds: [],
  fixKinds: [],
  reducers: [
    "broker-campaign-send", "broker-campaign-event",
    "broker-campaign-followup", "broker-campaign-followup-done",
  ],
  stateKeys: [
    "brokerCampaigns", "brokerCampaignEvents", "brokerFollowUps",
  ],
  slices: 1,
};
