/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-docread.samples",
  ],
  sections: [
    "broker-docread",
  ],
  reducers: [
    "broker-docread-save",
  ],
  stateKeys: [
    "brokerDocReads", "brokerNextDocRead",
  ],
  audits: [
    "broker-docread-save",
  ],
  slices: 1,
};
