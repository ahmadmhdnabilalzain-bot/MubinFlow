/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [] as string[],
  reducers: [
    "book-assign", "book-share-out",
  ],
  stateKeys: [
    "brokerBook",
  ],
  slices: 1,
};
