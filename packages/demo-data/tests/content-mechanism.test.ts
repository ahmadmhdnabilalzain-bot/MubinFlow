import { afterEach, describe, expect, it } from "vitest";
import {
  registerContent, registeredKeys,
} from "../src/content-registry";
import {
  activateWorkforce, content, term, Term, type WorkforceIdentity,
} from "../src/workforce";

const who: WorkforceIdentity = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };
const SHIPPED = { roles: ["bank prose"] };

registerContent("broker", "probe-mechanism", { roles: ["broker prose"] });

describe("content(key, shipped)", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("returns the shipped table for every workforce but the broker",
    () => {
      const ids = ["default", "bank", "insurer", "construction"] as const;
      for (const id of ids) {
        activateWorkforce(id, who);
        expect(content("probe-mechanism", SHIPPED)).toBe(SHIPPED);
      }
    });

  it("returns the broker's table when the broker is active", () => {
    activateWorkforce("broker", who);
    expect(content("probe-mechanism", SHIPPED).roles)
      .toEqual(["broker prose"]);
  });

  it("falls back to shipped for a key the broker did not register",
    () => {
      activateWorkforce("broker", who);
      expect(content("no-such-key", SHIPPED)).toBe(SHIPPED);
    });

  it("refuses a second registration of the same key", () => {
    expect(() => registerContent("broker", "probe-mechanism", {}))
      .toThrow(/DEMO_CONTENT_TWICE/);
  });

  it("lists registered keys sorted", () => {
    expect(registeredKeys("broker")).toContain("probe-mechanism");
    expect(registeredKeys("nobody")).toEqual([]);
  });
});

describe("trade terms client and office", () => {
  afterEach(() => { activateWorkforce("default"); });

  it("the bank says customer and branch", () => {
    for (const id of ["default", "bank", "insurer"] as const) {
      activateWorkforce(id, who);
      expect(term("client")).toBe("customer");
      expect(term("office")).toBe("branch");
    }
  });

  it("the broker says client and office", () => {
    activateWorkforce("broker", who);
    expect(term("client")).toBe("client");
    expect(term("office")).toBe("office");
    expect(Term("client")).toBe("Client");
  });
});
