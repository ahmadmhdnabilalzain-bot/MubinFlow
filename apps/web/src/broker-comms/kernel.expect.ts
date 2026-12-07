/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-comms.inbox", "broker-comms.templates",
  ],
  sections: [
    "broker-comms",
  ],
  itemKinds: [],
  fixKinds: [],
  reducers: [
    "broker-comms-send",
  ],
  stateKeys: [
    "brokerSent",
  ],
  slices: 1,
};
