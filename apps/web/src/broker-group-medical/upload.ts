import { parseCsv } from "../lib/csv";
import { ageOn, diffDays, type Emirate } from "./source";
import type { CensusRow } from "./census";
import type { NewMemberInput } from "./endorse";

/**
 * A census file (CSV) read in the browser: nothing is uploaded. Every
 * row is checked and every problem is listed with its row number and a
 * plain sentence; nothing is applied while any problem remains, so a
 * half-read file never changes the census.
 *
 * Columns (any order, header names as below, case ignored):
 * name, relation, dob, gender, emirates_id, visa_expiry, emirate,
 * employee, join_date. `employee` names the employee a spouse or child
 * depends on (their name as it is in the census); it is left empty for
 * an employee.
 */
export const COLUMNS = ["name", "relation", "dob", "gender",
  "emirates_id", "visa_expiry", "emirate", "employee", "join_date",
] as const;
export type Column = (typeof COLUMNS)[number];

/** The columns the page names, in the words a person reads. */
export const COLUMN_WORDS =
  "Emirates ID, visa ends, joining date";

export const SAMPLE_CSV = [COLUMNS.join(","),
  "Samira Demo-Hadid,employee,1990-04-12,female,784-1990-1234567-1," +
    "2027-08-30,Dubai,,2026-11-01",
  "Nour Demo-Hadid,child,2024-02-03,female,784-2024-7654321-2," +
    "2027-08-30,Dubai,Samira Demo-Hadid,2026-11-01"].join("\n");

export interface RowProblem { row: number; text: string }

export interface UploadResult {
  /** Why the file cannot be read at all, or null. */
  fatal: string | null;
  rows: { row: number; input: NewMemberInput; employeeName: string }[];
  problems: RowProblem[];
}

const EMIRATES: readonly Emirate[] = ["Dubai", "Abu Dhabi", "Sharjah"];
const MAX_ROWS = 500;
const isDate = (s: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number) as [number, number, number];
  const days = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
    ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return m >= 1 && m <= 12 && d >= 1 && d <= days[m - 1]!;
};
/** A fictional Emirates ID: 784-YYYY-NNNNNNN-C, digits only. */
export const isEmiratesId = (s: string): boolean =>
  /^784-\d{4}-\d{7}-\d$/.test(s);

export function readCensusCsv(text: string, today: string,
  existing: readonly CensusRow[], policy: { start: string; end: string },
  emiratesIds: ReadonlySet<string>): UploadResult {
  const fatal = (why: string): UploadResult =>
    ({ fatal: why, rows: [], problems: [] });
  if (text.trim() === "") return fatal("The file is empty.");
  const all = parseCsv(text).filter((r) => r.some((c) => c.trim() !== ""));
  const [head, ...data] = all;
  if (head === undefined) return fatal("The file is empty.");
  const names = head.map((h) => h.trim().toLowerCase());
  const missing = COLUMNS.filter((c) => !names.includes(c));
  if (missing.length > 0) {
    return fatal(`The header is missing: ${missing.join(", ")}. ` +
      `The columns are ${COLUMNS.join(", ")}.`);
  }
  if (data.length === 0) return fatal("The file has a header and no rows.");
  if (data.length > MAX_ROWS) {
    return fatal(`The file has ${String(data.length)} rows; the most ` +
      `this page reads is ${String(MAX_ROWS)}.`);
  }
  const at = (cells: string[], c: Column): string =>
    (cells[names.indexOf(c)] ?? "").trim();
  const problems: RowProblem[] = [];
  const rows: UploadResult["rows"] = [];
  const seen = new Set<string>();
  const inFile = new Set<string>();
  data.forEach((cells, i) => {
    const row = i + 1;
    const bad = (text: string): void => { problems.push({ row, text }); };
    const name = at(cells, "name");
    const relation = at(cells, "relation").toLowerCase();
    const dob = at(cells, "dob");
    const gender = at(cells, "gender").toLowerCase();
    const eid = at(cells, "emirates_id");
    const visa = at(cells, "visa_expiry");
    const emirate = EMIRATES.find((e) => e.toLowerCase() ===
      at(cells, "emirate").toLowerCase());
    const employee = at(cells, "employee");
    const join = at(cells, "join_date");
    const before = problems.length;
    if (name === "") bad("The name is empty.");
    if (relation !== "employee" && relation !== "spouse" &&
      relation !== "child") {
      bad(`The relation "${relation}" is not employee, spouse or child.`);
    }
    if (!isDate(dob)) {
      bad(`The date of birth "${dob}" is not a date. Use year-month-day.`);
    } else if (dob > today) bad("The date of birth is in the future.");
    if (gender !== "female" && gender !== "male") {
      bad(`The gender "${gender}" is not female or male.`);
    }
    if (!isEmiratesId(eid)) {
      bad(`The Emirates ID "${eid}" is not in the form ` +
        "784-YYYY-NNNNNNN-C.");
    } else if (emiratesIds.has(eid) || inFile.has(eid)) {
      bad(`The Emirates ID ${eid} is already in the census or twice ` +
        "in this file.");
    }
    if (!isDate(visa)) {
      bad(`The visa end date "${visa}" is not a date.`);
    }
    if (emirate === undefined) {
      bad(`The emirate "${at(cells, "emirate")}" is not Dubai, Abu ` +
        "Dhabi or Sharjah.");
    }
    if (!isDate(join)) {
      bad(`The join date "${join}" is not a date.`);
    } else if (join < policy.start || join > policy.end) {
      bad(`The join date ${join} is outside the policy year ` +
        `(${policy.start} to ${policy.end}).`);
    } else if (diffDays(today, join) < -60) {
      bad("The join date is more than 60 days in the past.");
    }
    if (relation === "employee" && employee !== "") {
      bad("An employee has no \"employee\" value: leave it empty.");
    }
    let parent: string | undefined;
    if (relation === "spouse" || relation === "child") {
      const fromCensus = existing.find((r) => r.relation === "employee" &&
        r.name === employee && r.leftOn === null)?.id;
      const fromFile = data.some((c) => at(c, "relation")
        .toLowerCase() === "employee" && at(c, "name") === employee);
      if (employee === "") bad("A spouse or child needs the employee " +
        "they depend on.");
      else if (fromCensus === undefined && !fromFile) {
        bad(`The employee "${employee}" is not in the census or in this ` +
          "file.");
      } else parent = fromCensus ?? `file:${employee}`;
    }
    if (relation === "child" && isDate(dob) && isDate(join) &&
      ageOn(dob, join) > 25) {
      bad("A child older than 25 on the join date is not covered here.");
    }
    if (isEmiratesId(eid)) inFile.add(eid);
    const key = `${name}|${dob}`;
    if (name !== "" && seen.has(key)) bad("This person is in the file twice.");
    seen.add(key);
    if (problems.length === before && emirate !== undefined) {
      rows.push({ row, employeeName: employee, input: {
        name, relation: relation as NewMemberInput["relation"],
        ...(parent !== undefined ? { dependantOfId: parent } : {}),
        gender: gender as NewMemberInput["gender"], dob, emiratesId: eid,
        emirate, visaExpiry: visa, joinedOn: join } });
    }
  });
  return { fatal: null, rows, problems };
}
