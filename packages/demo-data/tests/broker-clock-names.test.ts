import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "../src/broker/book";
import { BROKER_NOW, BROKER_TODAY } from "../src/broker/types";

/**
 * Two rules the broker data set must keep (docs/broker/DATA.md, "Names"
 * and "Clock"):
 *  - nothing is stamped after the demo clock (BROKER_NOW, 10:00 today);
 *  - no two different people share a full name, and no two different
 *    clients share an email address.
 */

const book = buildBrokerBook();
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Every date-time string in the book, with its path (for messages). */
function stampsIn(value: unknown, path = "book", out: string[] = []):
  string[] {
  if (typeof value === "string" && DATE_TIME.test(value)) {
    out.push(`${path}=${value}`);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => stampsIn(v, `${path}[${i}]`, out));
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      stampsIn(v, `${path}.${k}`, out);
    }
  }
  return out;
}

/** Day-only fields that record something that has already happened. */
const PAST_DAY_KEYS = new Set(["uploadedOn", "filedOn", "incidentOn",
  "receivedOn", "doneOn", "createdOn", "lastActivityOn", "stageSince",
  "requestedOn", "sentOn", "quotedOn"]);

function pastDaysIn(value: unknown, path = "book", out: string[] = []):
  string[] {
  if (Array.isArray(value)) {
    value.forEach((v, i) => pastDaysIn(v, `${path}[${i}]`, out));
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (PAST_DAY_KEYS.has(k) && typeof v === "string" && DATE.test(v)) {
        out.push(`${path}.${k}=${v}`);
      }
      pastDaysIn(v, `${path}.${k}`, out);
    }
  }
  return out;
}

describe("broker clock: nothing is stamped after BROKER_NOW", () => {
  it("every date-time in the book is at or before the demo clock", () => {
    const late = stampsIn(book).filter((s) => s.split("=")[1]! > BROKER_NOW);
    expect(late).toEqual([]);
  });

  it("every message, claim step, payment and quote is at or before", () => {
    const stamped = [
      ...book.messages.map((m) => m.at),
      ...book.claims.flatMap((c) => c.history.map((h) => h.at)),
      ...book.payments.map((p) => p.at),
      ...book.quotes.flatMap((q) => [q.sharedAt, q.acceptedAt]
        .filter((x): x is string => x !== undefined)),
    ];
    expect(stamped.length).toBeGreaterThan(600);
    expect(stamped.filter((t) => t > BROKER_NOW)).toEqual([]);
  });

  it("day-only records of past events are not after today", () => {
    const future = pastDaysIn(book).filter((s) => s.split("=")[1]!
      > BROKER_TODAY);
    expect(future).toEqual([]);
  });

  it("the client 007 chats of today stay before the clock", () => {
    const today = book.messages.filter((m) => m.clientId === "cli-007"
      && m.at.startsWith(BROKER_TODAY));
    for (const m of today) expect(m.at <= BROKER_NOW).toBe(true);
  });
});

describe("broker names: unique people", () => {
  const people: { name: string; who: string }[] = [
    ...book.clients.map((c) => ({ name: c.name, who: `client ${c.id}` })),
    ...book.clients.flatMap((c) => c.contactPerson
      ? [{ name: c.contactPerson.name, who: `contact of ${c.id}` }] : []),
    ...book.members.map((m) => ({ name: m.name, who: `member ${m.id}` })),
    ...book.opportunities.filter((o) => !o.clientId)
      .map((o) => ({ name: o.prospectName, who: `prospect ${o.id}` })),
  ];

  it("no two different clients share a full name", () => {
    const seen = new Map<string, string>();
    const clash: string[] = [];
    for (const c of book.clients) {
      const was = seen.get(c.name);
      if (was) clash.push(`${c.name}: ${was} and ${c.id}`);
      else seen.set(c.name, c.id);
    }
    expect(clash).toEqual([]);
  });

  it("no two different people share a full name", () => {
    const seen = new Map<string, string>();
    const clash: string[] = [];
    for (const p of people) {
      const was = seen.get(p.name);
      if (was && was !== p.who) clash.push(`${p.name}: ${was} and ${p.who}`);
      else seen.set(p.name, p.who);
    }
    expect(clash).toEqual([]);
  });

  it("no two different clients share an email address", () => {
    const emails = book.clients.map((c) => c.email);
    expect(new Set(emails).size).toBe(emails.length);
  });

  it("cli-053 keeps the name the specs and the demo script use", () => {
    expect(book.clients.find((c) => c.id === "cli-053")!.name)
      .toBe("Faisal Barakat");
  });
});
