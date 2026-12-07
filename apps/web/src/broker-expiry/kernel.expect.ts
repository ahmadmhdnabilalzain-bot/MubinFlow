/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-expiry.list",
  ],
  sections: [
    "broker-expiry",
  ],
  reducers: [
    "bkexp-task", "bkexp-task-undo", "bkexp-remind", "bkexp-remind-undo",
  ],
  stateKeys: [
    "bkExp",
  ],
  slices: 1,
};
