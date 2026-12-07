/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-group-medical.companies",
  ],
  sections: [
    "broker-group-medical",
  ],
  reducers: [
    "broker-gm-add", "broker-gm-leave", "broker-gm-undo",
    "broker-gm-advance",
    "broker-gm-upload", "broker-gm-upload-undo",
  ],
  stateKeys: [
    "gmAdded", "gmEndorsements", "gmUploads", "nextGmEndorsement",
    "nextGmUpload",
  ],
  slices: 1,
};
