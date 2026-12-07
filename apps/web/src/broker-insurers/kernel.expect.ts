/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-insurers.overview", "broker-insurers.prepare",
  ],
  sections: [
    "broker-insurers",
  ],
  reducers: [
    "bkremit-prepare", "bkremit-release", "bkremit-unprepare",
    "bkremit-unrelease",
  ],
  stateKeys: [
    "bkRemit",
  ],
  slices: 1,
};
