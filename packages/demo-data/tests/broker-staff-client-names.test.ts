import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "../src/broker/book";
import { BROKER } from "../src/workforce-broker";

/**
 * In the broker company no staff display name equals a broker client
 * name (a client, a household member or a company contact), so the
 * sign-in seats and a premium invoice never show the same person twice.
 */
const book = buildBrokerBook();
const norm = (s: string): string => s.trim().toLowerCase();

describe("broker staff and client names", () => {
  const staff = BROKER.staff.map((s) => norm(s.name));
  const clients = new Set([
    ...book.clients.map((c) => norm(c.name)),
    ...book.clients.flatMap((c) => c.contactPerson === undefined
      ? [] : [norm(c.contactPerson.name)]),
  ]);

  it("has staff and clients to compare", () => {
    expect(staff.length).toBeGreaterThan(0);
    expect(clients.size).toBeGreaterThan(0);
  });

  it("no staff display name equals a client name", () => {
    expect(staff.filter((n) => clients.has(n))).toEqual([]);
  });

  it("no two staff share a display name", () => {
    expect(new Set(staff).size).toBe(staff.length);
  });

  it("every company client carries Demo", () => {
    const companies = book.clients.filter((c) => c.kind === "company");
    expect(companies.length).toBeGreaterThan(0);
    expect(companies.filter((c) => !/\bDemo\b/.test(c.name))
      .map((c) => c.name)).toEqual([]);
  });
});
