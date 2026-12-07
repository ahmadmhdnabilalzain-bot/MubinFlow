import { describe, expect, it } from "vitest";
import { emirateCase, W } from "../../src/broker-quotes/words";

describe("a renewal quotation names the emirate with capitals", () => {
  it("writes Abu Dhabi, Dubai and Sharjah as names", () => {
    expect(emirateCase("Essential Care is not sold in abu dhabi."))
      .toBe("Essential Care is not sold in Abu Dhabi.");
    expect(emirateCase("Care is not sold in dubai.")).toBe(
      "Care is not sold in Dubai.");
    expect(emirateCase("Care is not sold in umm al quwain.")).toBe(
      "Care is not sold in Umm Al Quwain.");
  });

  it("leaves every other sentence alone", () => {
    const t = "Family Care needs at least 5 members.";
    expect(emirateCase(t)).toBe(t);
  });

  it("the panel's line carries it", () => {
    expect(W.cannotQuote("Essential Care is not sold in abu dhabi."))
      .toBe("Cannot quote this risk: Essential Care is not sold in " +
        "Abu Dhabi.");
  });
});
