import { describe, expect, it } from "vitest";
import { BLANK_CAR } from "../../src/broker-funnel/samples";
import {
  aboutProblems, addYears, carProblems, chassisOk, emailOk, mobileKey,
  mobileOk, yearsBetween,
} from "../../src/broker-funnel/validate";
import { valueRange } from "../../src/broker-funnel/value";

const TODAY = "2026-10-27";
const car = { ...BLANK_CAR, make: "Toyota", model: "Corolla", year: "2021",
  plate: "DX A 7012", chassis: "SMP9C2L3R4N5T6V70",
  firstReg: "2021-03-14", testDate: "2026-03-02", dob: "1990-05-14",
  licenceIssue: "2010-06-01", yearsNoClaim: "3", value: "55000" };
const range = valueRange("saloon", 2021, TODAY);
const bad = (c: typeof car) => carProblems(c, { today: TODAY, range });

describe("the chassis number", () => {
  it("is 17 letters and digits, never I, O or Q", () => {
    expect(chassisOk("SMP9C2L3R4N5T6V70")).toBe(true);
    expect(chassisOk("smp9c2l3r4n5t6v70")).toBe(true);
    expect(chassisOk("SMP9C2L3R4N5T6V7")).toBe(false);
    expect(chassisOk("SMP9C2L3R4N5T6V70X")).toBe(false);
    for (const x of ["I", "O", "Q"]) {
      expect(chassisOk(`SMP9C2L3R4N5T6V7${x}`)).toBe(false);
    }
    expect(chassisOk("SMP9C2L3R4N5T6V7-")).toBe(false);
  });
});

describe("the visitor's own details", () => {
  it("takes a UAE mobile in its usual shapes", () => {
    for (const m of ["0501234567", "050 123 4567", "+971501234567",
      "00971 50 123 4567"]) expect(mobileOk(m)).toBe(true);
    for (const m of ["", "0401234567", "05012345", "+441234567890"]) {
      expect(mobileOk(m)).toBe(false);
    }
    expect(mobileKey("+971 50 123 4567")).toBe(mobileKey("0501234567"));
  });

  it("names what is wrong, field by field", () => {
    const p = aboutProblems({ name: "A", mobile: "12", email: "x",
      emirate: "dubai" });
    expect(Object.keys(p).sort()).toEqual(["email", "mobile", "name"]);
    expect(aboutProblems({ name: "Sara Demo", mobile: "0501234567",
      email: "sara@demo.example", emirate: "dubai" })).toEqual({});
    expect(emailOk("a@b.co")).toBe(true);
  });
});

describe("the car and the driver", () => {
  it("a complete, sensible car has nothing wrong", () => {
    expect(bad(car)).toEqual({});
  });

  it("checks the driver's age: 18 up, and the licence from 18", () => {
    expect(bad({ ...car, dob: "2010-01-01" })["dob"]).toBeDefined();
    expect(bad({ ...car, dob: "2008-10-28" })["dob"]).toBeDefined();
    expect(bad({ ...car, dob: "2008-10-27", licenceIssue: "2026-10-27",
      yearsNoClaim: "0" })["dob"]).toBeUndefined();
    expect(bad({ ...car, licenceIssue: "2007-01-01" })["licenceIssue"])
      .toBeDefined();
    expect(bad({ ...car, licenceIssue: "2027-01-01" })["licenceIssue"])
      .toBeDefined();
  });

  it("years without a claim cannot beat the years of the licence", () => {
    expect(bad({ ...car, yearsNoClaim: "16" })["yearsNoClaim"])
      .toBeUndefined();
    expect(bad({ ...car, yearsNoClaim: "17" })["yearsNoClaim"])
      .toBeDefined();
    expect(bad({ ...car, yearsNoClaim: "-1" })["yearsNoClaim"])
      .toBeDefined();
  });

  it("the value stays in the allowed range of the suggestion", () => {
    expect(bad({ ...car, value: String(range.min - 500) })["value"])
      .toBeDefined();
    expect(bad({ ...car, value: String(range.max + 500) })["value"])
      .toBeDefined();
    expect(bad({ ...car, value: String(range.suggested) })["value"])
      .toBeUndefined();
  });

  it("dates cannot be in the future; a new car needs no card dates", () => {
    expect(bad({ ...car, firstReg: "2027-01-01" })["firstReg"])
      .toBeDefined();
    expect(bad({ ...car, testDate: "2027-01-01" })["testDate"])
      .toBeDefined();
    const fresh = { ...car, mode: "new" as const, firstReg: "",
      testDate: "", plate: "" };
    expect(bad(fresh)["firstReg"]).toBeUndefined();
    expect(bad(fresh)["testDate"]).toBeUndefined();
    expect(bad({ ...fresh, chassis: "BAD" })["chassis"]).toBeDefined();
  });

  it("whole years between days, and a day a year later", () => {
    expect(yearsBetween("1990-05-14", TODAY)).toBe(36);
    expect(yearsBetween("1990-11-14", TODAY)).toBe(35);
    expect(yearsBetween("nope", TODAY)).toBe(-1);
    expect(addYears("2024-02-29", 1)).toBe("2025-02-28");
    expect(addYears("2026-10-27", 1)).toBe("2027-10-27");
  });
});

describe("the suggested value", () => {
  it("falls with age and keeps a 15% range, in steps of AED 500", () => {
    const young = valueRange("saloon", 2026, TODAY);
    const old = valueRange("saloon", 2016, TODAY);
    expect(young.suggested).toBeGreaterThan(old.suggested);
    expect(range.min).toBeLessThan(range.suggested);
    expect(range.max).toBeGreaterThan(range.suggested);
    for (const n of [range.min, range.suggested, range.max]) {
      expect(n % 500).toBe(0);
    }
  });
});

describe("calendar days without a clock", () => {
  it("knows real days, and moves across months and leap years", async () => {
    const { addDays, isoValid } = await import(
      "../../src/broker-funnel/days");
    expect(isoValid("2024-02-29")).toBe(true);
    expect(isoValid("2026-02-29")).toBe(false);
    expect(isoValid("2026-13-01")).toBe(false);
    expect(addDays("2026-10-27", 5)).toBe("2026-11-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-10-27", -90)).toBe("2026-07-29");
  });
});
