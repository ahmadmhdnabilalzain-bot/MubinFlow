import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PhoneLabel } from "../../src/broker-shell/PhoneLabel";
import { W as COMMISSION } from "../../src/broker-commission/words";
import { W as FLEET } from "../../src/broker-fleets/words";
import { say } from "../../src/broker-group-medical/words";

const src = (p: string): string =>
  readFileSync(resolve(process.cwd(), "src", p), "utf8");

describe("PhoneLabel", () => {
  it("puts the label before the value", () => {
    const html = renderToStaticMarkup(
      <PhoneLabel label="Members">73</PhoneLabel>);
    expect(html).toMatch(/Members<\/span>73/);
  });

  it("is hidden on wide screens and shown on phones", () => {
    const css = src("broker-shell/PhoneLabel.module.css");
    expect(css).toMatch(/\.tag \{\s*display: none;/);
    expect(css).toMatch(
      /@media \(max-width: 760px\) \{\s*\.tag \{\s*display: block;/);
  });
});

describe("list rows name each figure on phone", () => {
  it("group medical: members, premium, end date, changes, dates", () => {
    const view = src("broker-group-medical/GroupMedicalView.tsx");
    for (const key of ["col.members", "stat.annual", "col.ends",
      "col.open", "col.near"]) {
      expect(view).toContain(`<PhoneLabel label={say("${key}")}>`);
      expect(say(key as never).length).toBeGreaterThan(0);
    }
    expect(say("col.members")).toBe("Members");
    expect(say("col.open")).toBe("Changes this month");
    expect(say("col.near")).toBe("Dates to act on");
  });

  it("fleets: vehicles, policies and premium", () => {
    const view = src("broker-fleets/FleetsView.tsx");
    for (const w of ["vehicles", "motorPolicies", "motorPremium"]) {
      expect(view).toContain(`<PhoneLabel label={W.${w}}>`);
    }
    expect(FLEET.vehicles).toBe("Vehicles");
    expect(FLEET.motorPolicies).toBe("Motor policies");
  });

  it("statements: expected, received and difference", () => {
    const view = src("broker-commission/Statements.tsx");
    for (const w of ["expected", "received", "difference"]) {
      expect(view).toContain(`<PhoneLabel label={W.${w}}>`);
    }
    expect(COMMISSION.expected).toBe("Expected");
    expect(COMMISSION.received).toBe("On the statement");
    expect(COMMISSION.difference).toBe("Difference");
  });
});
