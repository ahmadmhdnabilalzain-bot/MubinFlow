/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-renewals.list",
  ],
  reducers: [
    "broker-renewal-close", "broker-renewal-remind",
  ],
  stateKeys: [
    "brokerRenewal",
  ],
  slices: 1,
};
