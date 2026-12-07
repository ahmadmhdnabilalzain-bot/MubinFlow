/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-docs.scan", "broker-docs.onboarding",
  ],
  sections: [
    "broker-docs",
  ],
  reducers: [
    "broker-docs-file", "broker-docs-file-undo", "broker-docs-onboard",
  ],
  stateKeys: [
    "brokerFiled", "brokerNextFiled", "brokerOnboard", "brokerNextOnboard",
  ],
  audits: [
    "broker-docs-file", "broker-docs-file-undo", "broker-docs-onboard",
  ],
  slices: 1,
};
