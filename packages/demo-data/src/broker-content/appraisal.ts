import { registerContent } from "../content-registry";

/**
 * Appraisal wording for the broker (DB2). The competency "Client focus"
 * and the cycle name follow the trade terms client and office (see
 * appraisal.ts and appraisal-seed.ts); the list of training wishes is
 * two texts that need their own words. FICTIONAL.
 */
registerContent("broker", "apprTraining", ["Excel for reporting",
  "Client conversations", "Insurance conduct refresher",
  "Leading a small team", "Presenting to managers"]);
registerContent("broker", "apprCycleName",
  "Offices and operations review, Q4 2026");
