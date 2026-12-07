/** What this module adds, read by kernel-registry.test.ts. */
export default {
  reducers: [
    "broker-reimb-seed", "broker-reimb-agreement", "broker-reimb-doc",
    "broker-reimb-submit", "broker-reimb-reply", "broker-reimb-unsubmit",
  ],
  stateKeys: [
    "brokerReimb",
  ],
  slices: 1,
};
