import { describe, expect, it } from "vitest";
import { deskOppId } from "../../src/broker-links/model";
import { acceptedOppId } from "../../src/crm/issue-accept";

describe("broker pages name the desk opportunity as the desk does", () => {
  it("a new prospect's accepted quotation", () => {
    for (const q of ["bq-0001", "qt-007", "x"]) {
      expect(deskOppId(q)).toBe(acceptedOppId({ oppId: null, quoteId: q }));
    }
  });
});
