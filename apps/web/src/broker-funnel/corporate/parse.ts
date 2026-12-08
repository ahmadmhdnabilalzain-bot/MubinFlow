import { fils, type Fils } from "@payroll/engine";
import { toIso } from "../../broker-docread/dates";
import { ageBandOf, ageOn } from "../../broker-group-medical/source";

/**
 * Reading the two files a company sends with a quote request (corporate
 * funnel): a vehicle list and a staff census. Both are plain comma
 * separated text; the first row names the columns. The reading is
 * simulated for the demo (no real scanner), but the parsing is real and
 * pure: no clock (the demo's day is passed in), no state. A row that
 * cannot be read is reported with its line number and left out, so the
 * company sees what to fix; nothing is guessed.
 */

export interface VehicleRow {
  make: string;
  model: string;
  year: number;
  valueFils: Fils;
  plate: string;
}

export interface CensusMember {
  name: string;
  relation: "employee" | "spouse" | "child";
  gender: "female" | "male";
  dob: string;
  category: string;
  /** The employee a dependant belongs to, by name ("" for an employee). */
  dependantOf: string;
}

export interface ReadResult<T> {
  rows: T[];
  /** One plain sentence per row that could not be read. */
  problems: string[];
}

export const VEHICLE_HEADER = "make,model,year,value_aed,plate";
export const CENSUS_HEADER = "name,relation,gender,date_of_birth," +
  "category,employee_name";

/** The sample vehicle template: fictional plates, round values. */
export const VEHICLE_SAMPLE = [VEHICLE_HEADER,
  "Nissan,Urvan,2024,84500,DX A 1201",
  "Ford,Transit,2023,79000,DX A 1202",
  "Hyundai,H1,2022,72500,DX B 4410",
  "Toyota,Hiace,2024,88000,DX B 4411",
  "Mitsubishi,L200,2023,96000,DX C 7305",
  "Isuzu,NPR,2022,118000,DX C 7306"].join("\n");

/** The sample census template: fictional staff and dependants. */
export const CENSUS_SAMPLE = [CENSUS_HEADER,
  "Faris Al Naqbi,employee,male,1989-04-12,A,",
  "Maha Al Naqbi,spouse,female,1991-09-03,A,Faris Al Naqbi",
  "Zayed Al Naqbi,child,male,2019-02-14,A,Faris Al Naqbi",
  "Leena Ostrova,employee,female,1996-11-27,B,",
  "Tariq Menon,employee,male,1983-06-30,B,",
  "Sama Menon,spouse,female,1985-01-19,B,Tariq Menon",
  "Hessa Farouk,employee,female,1978-12-05,A,",
  "Idris Okafor,employee,male,2001-03-22,C,"].join("\n");

const cells = (line: string): string[] =>
  line.split(",").map((c) => c.trim());

const lines = (text: string): string[] =>
  text.replace(/\r/g, "").split("\n").filter((l) => l.trim() !== "");

/** AED text ("84,500" or "84500.50") to whole fils, or null. */
export function aedToFils(text: string): Fils | null {
  const t = text.replace(/[,\s]/g, "").replace(/^AED/i, "");
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  const whole = BigInt(m[1] ?? "0") * 100n;
  const part = BigInt((m[2] ?? "").padEnd(2, "0") || "0");
  return fils(whole + part);
}

/** Read a vehicle list. `today` is the demo's day (for the year check). */
export function readVehicles(text: string, today: string)
  : ReadResult<VehicleRow> {
  const out: ReadResult<VehicleRow> = { rows: [], problems: [] };
  const all = lines(text);
  if (all.length === 0) {
    out.problems.push("The file is empty.");
    return out;
  }
  const head = cells(all[0] ?? "").map((c) => c.toLowerCase());
  const want = VEHICLE_HEADER.split(",");
  if (want.some((w, i) => head[i] !== w)) {
    out.problems.push(`The first row must be: ${VEHICLE_HEADER}.`);
    return out;
  }
  const thisYear = Number(today.slice(0, 4));
  all.slice(1).forEach((line, i) => {
    const [make = "", model = "", year = "", value = "", plate = ""] =
      cells(line);
    const n = i + 2;
    const y = /^\d{4}$/.test(year) ? Number(year) : 0;
    const v = aedToFils(value);
    if (make === "" || model === "" || plate === "") {
      out.problems.push(`Row ${String(n)}: make, model and plate are ` +
        "needed.");
    } else if (y < 1990 || y > thisYear + 1) {
      out.problems.push(`Row ${String(n)}: the year is not valid.`);
    } else if (v === null || v <= 0n) {
      out.problems.push(`Row ${String(n)}: the value is not valid.`);
    } else out.rows.push({ make, model, year: y, valueFils: v, plate });
  });
  if (out.rows.length === 0 && out.problems.length === 0) {
    out.problems.push("The file has no vehicles.");
  }
  return out;
}

/** Read a census. */
export function readCensus(text: string, today: string)
  : ReadResult<CensusMember> {
  const out: ReadResult<CensusMember> = { rows: [], problems: [] };
  const all = lines(text);
  if (all.length === 0) {
    out.problems.push("The file is empty.");
    return out;
  }
  const head = cells(all[0] ?? "").map((c) => c.toLowerCase());
  const want = CENSUS_HEADER.split(",");
  if (want.some((w, i) => head[i] !== w)) {
    out.problems.push(`The first row must be: ${CENSUS_HEADER}.`);
    return out;
  }
  all.slice(1).forEach((line, i) => {
    const [name = "", rel = "", gender = "", dob = "", category = "",
      owner = ""] = cells(line);
    const n = i + 2;
    const relation = rel.toLowerCase();
    const sex = gender.toLowerCase();
    if (name === "") {
      out.problems.push(`Row ${String(n)}: the name is needed.`);
    } else if (relation !== "employee" && relation !== "spouse" &&
      relation !== "child") {
      out.problems.push(`Row ${String(n)} (${name}): relation must be ` +
        "employee, spouse or child.");
    } else if (sex !== "female" && sex !== "male") {
      out.problems.push(`Row ${String(n)} (${name}): gender must be ` +
        "female or male.");
    } else if (dob === "") {
      out.problems.push(`Row ${String(n)} (${name}): the date of birth ` +
        "is missing.");
    } else if (toIso(dob) === null) {
      out.problems.push(`Row ${String(n)} (${name}): ${dob} is not a ` +
        "real date. Write the date of birth as day/month/year.");
    } else if ((toIso(dob) as string) > today) {
      out.problems.push(`Row ${String(n)} (${name}): the date of birth ` +
        "must be in the past.");
    } else if (category === "") {
      out.problems.push(`Row ${String(n)} (${name}): the category is needed.`);
    } else if (relation !== "employee" && owner === "") {
      out.problems.push(`Row ${String(n)} (${name}): name the employee this ` +
        "person depends on.");
    } else {
      out.rows.push({ name, relation, gender: sex,
        dob: toIso(dob) as string,
        category: category.toUpperCase(), dependantOf: owner });
    }
  });
  if (out.rows.length === 0 && out.problems.length === 0) {
    out.problems.push("The file has no members.");
  }
  return out;
}

export interface CensusSummary {
  members: number;
  employees: number;
  dependants: number;
  byAgeBand: Record<string, number>;
  byGender: { female: number; male: number };
  byCategory: Record<string, number>;
}

/** The census as the broker reads it: counts by age band, gender,
 * category and dependants. Ages are worked at the demo's day. */
export function summariseCensus(rows: readonly CensusMember[],
  today: string): CensusSummary {
  const s: CensusSummary = { members: rows.length, employees: 0,
    dependants: 0, byAgeBand: {}, byGender: { female: 0, male: 0 },
    byCategory: {} };
  for (const r of rows) {
    if (r.relation === "employee") s.employees += 1;
    else s.dependants += 1;
    const band = ageBandOf(ageOn(r.dob, today));
    s.byAgeBand[band] = (s.byAgeBand[band] ?? 0) + 1;
    s.byGender[r.gender] += 1;
    s.byCategory[r.category] = (s.byCategory[r.category] ?? 0) + 1;
  }
  return s;
}

/** The sum of the listed vehicles' values, in whole fils. */
export const fleetValue = (rows: readonly VehicleRow[]): Fils =>
  fils(rows.reduce((sum, r) => sum + r.valueFils, 0n));
