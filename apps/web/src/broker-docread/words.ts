import type { Severity, Who } from "./types";

/** Every word on these screens, in one place. British spelling. */
export const W = {
  demo: "Demo reader: the live product uses a document-AI service.",
  sim: "Demo: reading is simulated. Nothing leaves your device.",
  drop: "Drop a file here, or choose one",
  dropHeading: "Upload the file",
  choose: "Choose a file",
  photo: "Take a photo",
  samples: "Sample documents",
  samplesLink: "Sample documents to try",
  reading: "Reading the file...",
  paper: "Paper",
  readOk: "Read from the file. Check it, then go on.",
  readSome: "I read some of it. Please type the rest.",
  readNone: "I could not read this file. Please type the details.",
  typeIt: "I could not read this part: please type it.",
  notesTitle: "Notes on this paper",
  noNotes: "No notes on this paper.",
  goOn: "Notes never stop you. You can continue.",
  preview: "Preview",
  remove: "Remove",
  fields: "What was read",
  skipped: "Not read:",
  kindLabel: "Which paper",
  save: "Save to the file",
  saved: "Saved on the file.",
  savedTitle: "Saved papers",
  recordNotes: "Notes on the client's papers",
  taskFor: "Check the papers",
  open: "Worth checking: a task was raised for the handler.",
  accept: "image/jpeg,image/png,image/webp,image/heic,image/heif," +
    ".jpg,.jpeg,.png,.webp,.heic,.heif,.pdf,application/pdf,.zip",
  acceptSheet: ".csv,.xlsx,text/csv,application/vnd.openxmlformats-" +
    "officedocument.spreadsheetml.sheet,.zip",
  packTitle: "Sample documents",
  packLede: "Plain, fictional papers, each marked SAMPLE, to upload and " +
    "see the notes on a real file. Some are made to bring a note out.",
  stateWord: "Demo files",
  packAll: "Download all (zip)",
  packWhy: "Each file is generated here from fictional data. No real " +
    "person or company is named.",
  pdf: "PDF", png: "Picture", csv: "CSV", xlsx: "XLSX",
  makingZip: "Preparing the pack...",
  zipFailed: "The pack could not be made here. Download the files one " +
    "at a time.",
  clean: "Clean paper",
  panelDemo: "Demo: made-up sample files, each marked SAMPLE. Use one " +
    "here, or download it and upload it yourself.",
  useSample: "Use this sample",
  downloadSample: "Download",
  readValues: "Read from the file:",
} as const;

/** What a visitor sees on each sample, with the note it brings out. */
export const SAMPLE_LABEL: Record<string, string> = {
  "eid-ok": "Sample: Emirates ID",
  "eid-expired": "Sample: expired Emirates ID",
  "eid-soon": "Sample: Emirates ID that ends soon",
  "licence-ok": "Sample: driving licence",
  "licence-new": "Sample: driving licence, new driver",
  "reg-ok": "Sample: registration card",
  "reg-mismatch": "Sample: registration card with a different chassis",
  "test-ok": "Sample: test certificate",
  "test-mismatch": "Sample: test certificate with a different chassis",
  "trade-ok": "Sample: trade licence",
  "passport-ok": "Sample: passport and visa",
  "salary-ok": "Sample: salary certificate",
  "deed-ok": "Sample: title deed",
  "deed-other-name": "Sample: title deed in another name",
  "tenancy-ok": "Sample: tenancy contract",
  "tenancy-expired": "Sample: expired tenancy contract",
  "tenancy-size": "Sample: tenancy contract, different size",
  "census": "Sample: staff census, one date of birth missing",
  "vehicles": "Sample: vehicle list, one chassis number missing",
  "assets": "Sample: location and asset schedule, one sum insured " +
    "missing",
  "civil-ok": "Sample: civil defence certificate",
  "civil-expired": "Sample: expired civil defence certificate",
};

export const SEVERITY_WORD: Record<Severity, string> = {
  note: "Note", check: "Worth checking" };

export const WHO_WORD: Record<Who, string> = {
  client: "For the client", handler: "For the handler" };

export const MARK_WORD = { sure: "Read", check: "Check", unsure:
  "Please type it" } as const;
