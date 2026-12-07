import { addDays, isoValid } from "@payroll/engine/crm";
import type { AboutForm, CarForm } from "./types";

/**
 * What is wrong with a step's answers, field by field (pure: the day
 * is passed in, nothing reads a clock). An empty object means the step
 * may go on. Messages are plain words; the screens show them as typed.
 */
export type Problems = Partial<Record<string, string>>;

export const MIN_DRIVER_AGE = 18;
export const MAX_DRIVER_AGE = 85;
export const OLDEST_CAR_YEAR = 2005;

const part = (d: string): [number, number, number] =>
  [Number(d.slice(0, 4)), Number(d.slice(5, 7)), Number(d.slice(8, 10))];

/** Whole years from `from` to `to` ("YYYY-MM-DD"), or -1 if not days. */
export function yearsBetween(from: string, to: string): number {
  if (!isoValid(from) || !isoValid(to)) return -1;
  const [fy, fm, fd] = part(from);
  const [ty, tm, td] = part(to);
  return ty - fy - (tm < fm || (tm === fm && td < fd) ? 1 : 0);
}

/** The same day some whole years later (29 February becomes 28). */
export function addYears(day: string, n: number): string {
  const [y, m, d] = part(day);
  const last = [31, ((y + n) % 4 === 0 && ((y + n) % 100 !== 0 ||
    (y + n) % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
  31][m - 1] ?? 28;
  const pad = (x: number, w: number): string => String(x).padStart(w, "0");
  return `${pad(y + n, 4)}-${pad(m, 2)}-${pad(Math.min(d, last), 2)}`;
}

/** A UAE mobile: 05x xxx xxxx, +971 5x ... or 00971 5x ... */
export function mobileOk(raw: string): boolean {
  const t = raw.replace(/[\s-]/g, "");
  return /^(?:\+971|00971|0)5\d{8}$/.test(t);
}

export const emailOk = (e: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** The same mobile in one shape, for matching a client by it. */
export function mobileKey(raw: string): string {
  const t = raw.replace(/[\s-]/g, "");
  return t.replace(/^(\+971|00971|0)/, "");
}

/** A chassis number: 17 letters and digits, never I, O or Q. */
export const CHASSIS = /^[A-HJ-NPR-Z0-9]{17}$/;
export const chassisOf = (raw: string): string =>
  raw.replace(/[\s-]/g, "").toUpperCase();
export const chassisOk = (raw: string): boolean =>
  CHASSIS.test(chassisOf(raw));

export function aboutProblems(a: AboutForm): Problems {
  const p: Problems = {};
  if (a.name.trim().length < 2) p["name"] = "Enter your full name.";
  if (!mobileOk(a.mobile)) {
    p["mobile"] = "Enter a UAE mobile, for example 050 123 4567.";
  }
  if (!emailOk(a.email)) p["email"] = "Enter an email address.";
  return p;
}

/** Allowed car value (whole dirhams) around a suggested one. */
export interface ValueRange { suggested: number; min: number; max: number }

export interface CarContext {
  today: string;
  range: ValueRange;
}

export function carProblems(c: CarForm, x: CarContext): Problems {
  const p: Problems = {};
  const yr = Number(c.year);
  const nextYear = Number(x.today.slice(0, 4)) + 1;
  if (c.make.trim() === "") p["make"] = "Enter the make.";
  if (c.model.trim() === "") p["model"] = "Enter the model.";
  if (!Number.isInteger(yr) || yr < OLDEST_CAR_YEAR || yr > nextYear) {
    p["year"] = `Enter a model year from ${OLDEST_CAR_YEAR} to ${nextYear}.`;
  }
  if (!chassisOk(c.chassis)) {
    p["chassis"] = "A chassis number has 17 letters and digits " +
      "(no I, O or Q).";
  }
  if (!/^[0-9]{1,2}$/.test(c.cylinders) || Number(c.cylinders) < 2) {
    p["cylinders"] = "Enter the number of cylinders.";
  }
  if (c.mode === "registered") {
    if (c.plate.trim().length < 3) p["plate"] = "Enter the plate number.";
    if (!isoValid(c.firstReg) || c.firstReg > x.today) {
      p["firstReg"] = "Enter the first registration date (not in the " +
        "future).";
    } else if (Number(c.firstReg.slice(0, 4)) < yr - 1) {
      p["firstReg"] = "First registration cannot be long before the " +
        "model year.";
    }
    if (!isoValid(c.testDate) || c.testDate > x.today) {
      p["testDate"] = "Enter the test date from the certificate (not " +
        "in the future).";
    }
  }
  const age = yearsBetween(c.dob, x.today);
  if (age < MIN_DRIVER_AGE || age > MAX_DRIVER_AGE) {
    p["dob"] = age < 0 ? "Enter your date of birth."
      : `The driver must be ${MIN_DRIVER_AGE} to ${MAX_DRIVER_AGE}.`;
  }
  if (c.licenceCountry.trim() === "") {
    p["licenceCountry"] = "Enter the country that issued the licence.";
  }
  const held = yearsBetween(c.licenceIssue, x.today);
  if (!isoValid(c.licenceIssue) || c.licenceIssue > x.today) {
    p["licenceIssue"] = "Enter the licence issue date (not in the future).";
  } else if (isoValid(c.dob) && yearsBetween(c.dob, c.licenceIssue) <
    MIN_DRIVER_AGE) {
    p["licenceIssue"] = "A licence is issued from age 18.";
  }
  const ncd = Number(c.yearsNoClaim);
  if (!/^[0-9]{1,2}$/.test(c.yearsNoClaim) || ncd > Math.max(held, 0)) {
    p["yearsNoClaim"] = "Enter whole years, not more than the years " +
      "you have held a licence.";
  }
  const v = Number(c.value);
  if (!/^[0-9]{4,7}$/.test(c.value) || v < x.range.min || v > x.range.max) {
    p["value"] = `Enter a value between AED ${x.range.min.toLocaleString(
      "en-GB")} and AED ${x.range.max.toLocaleString("en-GB")}.`;
  }
  if (c.insuranceEnd !== "") {
    const ok = isoValid(c.insuranceEnd) &&
      c.insuranceEnd >= addDays(x.today, -90) &&
      c.insuranceEnd <= addDays(x.today, 400);
    if (!ok) p["insuranceEnd"] = "Enter the end date of your current " +
      "cover, or leave it empty.";
  }
  return p;
}
