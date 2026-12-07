/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-quotes.list", "broker-quotes.new"],
  sections: ["broker-quotes"],
  itemKinds: [],
  fixKinds: [],
  reducers: [
    "bq-put", "bq-undo", "bq-template-add", "bq-template-delete",
  ],
  stateKeys: ["brokerQuotes"],
  slices: 1,
};
