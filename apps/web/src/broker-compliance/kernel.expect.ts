/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-compliance.audit"],
  sections: ["broker"],
  itemKinds: [],
  fixKinds: [],
  reducers: ["broker-consent-record"],
  audits: ["broker-consent-record"],
  stateKeys: ["brokerConsentAdded"],
  slices: 1,
};
