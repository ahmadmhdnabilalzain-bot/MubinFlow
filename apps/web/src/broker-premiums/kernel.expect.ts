/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "bkprem.premiums", "bkprem.pastdue", "bkprem.cash",
  ],
  sections: [
    "bkprem",
  ],
  itemKinds: [],
  fixKinds: [],
  reducers: [
    "bkprem-link-new", "bkprem-link-pay", "bkprem-plan-new",
    "bkprem-client-pay", "bkprem-endorsement-invoice",
    "bkprem-cancel", "bkprem-cancel-send", "bkprem-cancel-undo",
  ],
  stateKeys: [
    "bkPrem",
  ],
  slices: 1,
};
