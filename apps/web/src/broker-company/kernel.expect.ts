/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [],
  audits: ["bkco-fleet-request", "bkco-fleet-take",
    "bkco-quote-request"],
  sections: ["get-quote"],
  reducers: ["bkco-fleet-request", "bkco-fleet-take",
    "bkco-quote-request"],
  stateKeys: ["bkCoFleet", "bkCoQuotes", "nextBkCo"],
  slices: 1,
};
