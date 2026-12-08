/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-property.list"],
  sections: ["broker-property"],
  itemKinds: [],
  fixKinds: [],
  reducers: ["bkp-request", "bkp-quote-put", "bkp-accept", "bkp-place",
    "bkp-confirm", "bkp-issue", "bkp-paid", "bkp-endorse",
    "bkp-endorse-advance", "bkp-endorse-undo", "bkp-claim",
    "bkp-claim-advance"],
  audits: ["bkp-request", "bkp-quote-put", "bkp-accept", "bkp-place",
    "bkp-confirm", "bkp-issue", "bkp-paid", "bkp-endorse",
    "bkp-endorse-advance", "bkp-endorse-undo", "bkp-claim",
    "bkp-claim-advance"],
  stateKeys: ["bkProperty"],
  slices: 1,
};
