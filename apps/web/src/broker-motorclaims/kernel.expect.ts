/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-motorclaims.list", "broker-motorclaims.intake"],
  sections: ["broker-motorclaims"],
  reducers: ["brokermc-step"],
  audits: ["brokermc-step"],
  stateKeys: ["brokerMc"],
  slices: 1,
};
