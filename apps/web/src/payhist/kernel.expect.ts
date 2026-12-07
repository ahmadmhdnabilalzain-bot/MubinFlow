/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.salary-history",
  ],
  sections: [
    "payhist",
  ],
  reducers: [
    "ph-store", "ph-unstore", "ph-swift",
  ],
  stateKeys: [
    "payHist",
  ],
  slices: 1,
};
