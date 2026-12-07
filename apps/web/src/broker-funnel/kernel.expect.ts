/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-funnel.unfinished"],
  sections: ["get-quote"],
  reducers: ["funnel-put", "funnel-restore"],
  stateKeys: ["brokerFunnel"],
  slices: 1,
};
