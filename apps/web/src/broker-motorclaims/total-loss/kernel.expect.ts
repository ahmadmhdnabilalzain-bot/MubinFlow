/** What this module adds, read by kernel-registry.test.ts. */
export default {
  reducers: [
    "broker-tl-seed", "broker-tl-financed", "broker-tl-doc", "broker-tl-refund",
    "broker-tl-settle", "broker-tl-close", "broker-tl-unsettle",
  ],
  stateKeys: [
    "brokerTotalLoss",
  ],
  slices: 1,
};
