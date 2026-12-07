import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "../src/broker/book";
import { householdName } from "../src/broker/clients";

const book = buildBrokerBook();

const dupes = (names: readonly string[]): string[] => {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const n of names) {
    if (seen.has(n)) out.add(n);
    seen.add(n);
  }
  return [...out];
};

describe("broker book: display names are unique", () => {
  it("no two clients share a display name", () => {
    expect(dupes(book.clients.map((c) => c.name))).toEqual([]);
  });

  it("no two households share a display name", () => {
    expect(dupes(book.households.map((h) => h.name))).toEqual([]);
  });

  it("a household name never equals a client name", () => {
    const clients = new Set(book.clients.map((c) => c.name));
    expect(book.households.filter((h) => clients.has(h.name))).toEqual([]);
  });

  it("every household still says household", () => {
    for (const h of book.households) expect(h.name).toMatch(/ household/);
  });
});

describe("householdName", () => {
  it("keeps the plain name the first time", () => {
    expect(householdName("Khoury", "Dubai", new Set())).toBe(
      "Khoury household");
  });

  it("tells a repeat apart by area, then by number", () => {
    const taken = new Set<string>();
    const a = householdName("Khoury", "Dubai", taken);
    const b = householdName("Khoury", "Dubai", taken);
    expect(b).toBe("Khoury household (Jumeirah)");
    expect(a).not.toBe(b);
    for (let i = 0; i < 8; i++) householdName("Khoury", "Dubai", taken);
    expect(taken.size).toBe(10);
  });
});
