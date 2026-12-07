import { isBrokerNow } from "../demo/data/by-workforce";

/**
 * The broker company's pay-run wording (BK4, AW10 #9 and #10). Each
 * function returns the bank's text unchanged unless the active company
 * is the broker, so the bank reads exactly what it read before.
 *
 * One meaning for each word: "held out" is not in the salary file (no
 * valid payment account); "checked by Finance" is the Finance step of
 * the run; "notes" are the run's open items that nobody has marked
 * reviewed yet.
 */
const pick = (bank: string, broker: string): string =>
  isBrokerNow() ? broker : bank;

const count = (n: number, one: string, other: string): string =>
  (n === 1 ? one : other).replace("{count}", String(n));

/** The Check step's line about open items. */
export const notesLine = (bank: string, open: number): string =>
  pick(bank, open === 0 ? "No notes are open on the run."
    : count(open, "{count} note is open on the run.",
      "{count} notes are open on the run."));

/** "The run is already checked." said as Finance's own step. */
export const checkedLine = (bank: string): string =>
  pick(bank, "Finance has already checked this run.");

/** Sign-off, Checks: the title and the line of the open-items row. */
export const notesTitle = (bank: string): string =>
  pick(bank, "Notes on the run");
export const notesSub = (bank: string, open: number): string =>
  pick(bank, open === 0 ? "No notes are open"
    : count(open, "{count} note is open, not marked reviewed yet",
      "{count} notes are open, not marked reviewed yet"));

/** Sign-off, Held back: the same meaning of "held out" everywhere. */
export const heldNote = (bank: string, n: number): string =>
  pick(bank, count(n, "{count} person is held out of the file: no " +
    "valid payment account", "{count} people are held out of the file: " +
    "no valid payment account"));

/** Review: people the file cannot pay as it stands (held out, or in
 * the file with an account that fails its check). */
export const accountPanel = (bank: string): string =>
  pick(bank, "People whose payment account needs a fix");

/** Pay: the file is downloaded to read, not issued. */
export const downloadedUnissued = (bank: string, time: string,
  issued: boolean): string => issued ? bank : pick(bank,
  `Downloaded to read at ${time}. It is not issued yet.`);

/** Who issues the file, and why Record where it went is off. */
export const issuerNote = (bank: string): string =>
  pick(bank, "HR issues the file. The person who signed off the run " +
    "does not.");
export const recordNote = (bank: string): string =>
  pick(bank, "Type the reference the file was sent under to record " +
    "where it went.");
