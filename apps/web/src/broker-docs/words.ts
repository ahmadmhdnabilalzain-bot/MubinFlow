import type { Mark } from "../docread/types";

/**
 * Every word these screens show. English only: Arabic is parked for
 * this edition, so the Arabic locale shows the English text here.
 */
export const MARK_WORD: Record<Mark, string> = { sure: "Sure",
  check: "Check", unsure: "Unsure" };

export const SAMPLE_NOTE = "SAMPLE - fictional";
export const SCAN_LEDE = "Demo: scanning is simulated. The reader does " +
  "not read an image; it returns the sample's values with a mark. " +
  "Check each field, then file it on the client's record.";
export const WHY_MISSING = "Why this figure: still missing is what the " +
  "cover needs that is not on file. On file means a copy the book holds " +
  "that has not expired on the demo's date, or a reading you have filed.";

export const ONBOARD_TITLE = "New client onboarding";
export const KIND_WORD = { company: "Company", individual: "Individual" };
export const ONBOARD_COL = { client: "Client", intake: "Intake sent",
  welcome: "Welcome pack", missing: "Still missing" };
export const SENT_WORD = { yes: "Sent", no: "Not yet" };
export const STEP_STATE = { done: "Done", todo: "To do" };
export const ONBOARD_STEP = { intake: "Intake questionnaire",
  welcome: "Welcome pack" };
export const SEND_WORD = { intake: "Send intake",
  welcome: "Send welcome pack", request: "Request" };
export const PAPERS_HEAD = "Papers the cover needs";
export const PAPER_STATE = { missing: "Missing", onFile: "On file" };
export const STILL_MISSING = "Still missing:";
export const LOG_HEAD = "Log";
export const LOG_EMPTY = "Nothing sent yet.";
export const RECEIPT_WORD = "receipt";

export const SCAN_WORD = { title: "Scan a document", paper: "Paper",
  client: "Client", chooseClient: "Choose a client", vehicle: "Vehicle",
  chooseVehicle: "Choose a vehicle", scan: "Scan sample",
  fieldsToCheck: "Fields to check", checked: "I have checked this",
  file: "File on the client's record", filedHead: "Filed documents",
  filedOn: "Filed on", fields: "Fields", takeBack: "Take back",
  checklists: "Onboarding checklists" };
