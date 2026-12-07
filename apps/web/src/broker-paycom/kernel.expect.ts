/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-paycom.performance",
  ],
  sections: [
    "broker-performance",
  ],
  reducers: [
    "bpc-add", "bpc-undo",
  ],
  stateKeys: [
    "brokerPayCom",
  ],
  slices: 1,
};
