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
