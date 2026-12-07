/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-pipeline.issue"],
  sections: ["broker-pipeline"],
  reducers: ["broker-pipeline-place", "broker-pipeline-issue",
    "broker-pipeline-paid"],
  stateKeys: ["brokerPipeline"],
  slices: 1,
};
