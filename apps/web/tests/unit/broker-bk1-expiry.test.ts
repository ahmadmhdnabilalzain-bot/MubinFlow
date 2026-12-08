import { describe, expect, it } from "vitest";
import { buildBrokerBook, addDays } from "../../src/broker-premiums/source";
import {
  expiryItems, listsOf, reminderText, taskText, whenWords, WINDOW_DAYS,
} from "../../src/broker-expiry/model";
import { BKEXP_INITIAL, reduceBkExp } from "../../src/broker-expiry/state";
import { bkExpAudit } from "../../src/broker-expiry/audit";
import { factsOf } from "../../src/home/broker/facts";
import { INITIAL, type DemoState } from "../../src/demo/state";

const book = buildBrokerBook();
const today = book.today;
const stamp = { by: "p1", role: "employee" as never, on: today };

/** The book with one client's papers set to exact days from today. */
const withDays = (eid: number, visa: number) => {
  const c = book.clients.find((x) => x.kind === "individual")!;
  return { c, b: { ...book, vehicles: [], members: [],
    clients: [{ ...c, emiratesIdExpiry: addDays(today, eid),
      visaExpiry: addDays(today, visa) },
    ...book.clients.filter((x) => x.id !== c.id).map((x) => {
      const { emiratesIdExpiry: _a, visaExpiry: _b, ...rest } = x;
      return rest;
    })] } };
};

describe("documents expiring: the window", () => {
  it("day 30 is in, day 31 is out, today is in, yesterday expired", () => {
    const { b } = withDays(30, 31);
    const got = expiryItems(b, today);
    expect(got.map((i) => i.kind)).toEqual(["emirates-id"]);
    expect(got[0]!.days).toBe(WINDOW_DAYS);
    const t = expiryItems(withDays(0, -1).b, today);
    expect(t.map((i) => [i.kind, i.days])).toEqual([
      ["visa", -1], ["emirates-id", 0]]);
    const l = listsOf(t);
    expect(l.expiring.map((i) => i.kind)).toEqual(["emirates-id"]);
    expect(l.expired.map((i) => i.kind)).toEqual(["visa"]);
  });

  it("the sample book has both expiring and expired papers", () => {
    const l = listsOf(expiryItems(book, today));
    expect(l.expiring.length).toBeGreaterThan(3);
    expect(l.expired.length).toBeGreaterThan(1);
    for (const i of l.expiring) expect(i.days).toBeLessThanOrEqual(30);
    const kinds = new Set([...l.expiring, ...l.expired].map((i) => i.kind));
    expect(kinds.has("registration")).toBe(true);
    expect(kinds.has("visa")).toBe(true);
  });

  it("every item has a handler and an id of its own", () => {
    const got = expiryItems(book, today);
    expect(new Set(got.map((i) => i.id)).size).toBe(got.length);
    for (const i of got) expect(i.handler).toMatch(/^[A-Z]{2}-\d\d$/);
  });
});

describe("documents expiring: words and steps", () => {
  const item = expiryItems(book, today)[0]!;
  it("words are plain, with no promise and no authority", () => {
    const t = reminderText(item, "12 Nov 2026") + taskText(item);
    expect(t).not.toMatch(/approved|guarantee|compliant|fine/i);
    expect(whenWords(0)).toBe("today");
    expect(whenWords(5)).toBe("in 5 days");
    expect(whenWords(-3)).toBe("3 days ago");
  });

  it("a task and a reminder are made once, and can be undone", () => {
    let s = reduceBkExp(BKEXP_INITIAL, { type: "bkexp-task", id: item.id,
      handler: item.handler, stamp });
    s = reduceBkExp(s, { type: "bkexp-task", id: item.id,
      handler: "AH-02", stamp });
    expect(s.bkExp.tasks[item.id]!.handler).toBe(item.handler);
    s = reduceBkExp(s, { type: "bkexp-remind", id: item.id, channel: "sms",
      text: "x", stamp });
    expect(Object.keys(s.bkExp.reminders)).toEqual([item.id]);
    s = reduceBkExp(s, { type: "bkexp-task-undo", id: item.id });
    s = reduceBkExp(s, { type: "bkexp-remind-undo", id: item.id });
    expect(s.bkExp).toEqual(BKEXP_INITIAL.bkExp);
  });

  it("audit lines name the actor and never an amount or a name", () => {
    const c = { who: "Ana", make: (_c: string, _a: string, _s: unknown,
      text: string) => ({ text }) };
    const line = bkExpAudit({ type: "bkexp-remind", id: item.id,
      channel: "sms", text: "x", stamp }, c as never) as unknown as
      { text: string };
    expect(line.text).toMatch(/^Ana .*Demo, nothing was sent/);
    expect(line.text).not.toContain(item.clientName);
  });
});

describe("Home reads the expiry facts", () => {
  it("counts the window, the expired and the reminders", () => {
    const state = { ...INITIAL } as DemoState;
    const all = expiryItems(book, today);
    const f = factsOf(state);
    expect(f.expiry.soon + f.expiry.expired).toBe(all.length);
    // OB2: "mine" is the seat's own book; a seat that sees all holds
    // every document (a salesperson's own is in broker-ob2-book.test).
    expect(f.expiryMine.soon + f.expiryMine.expired).toBe(all.length);
    expect(f.expiry.reminded).toBe(0);
    const id = all[0]!.id;
    const next = reduceBkExp(state, { type: "bkexp-remind", id,
      channel: "sms", text: "x", stamp });
    expect(factsOf(next).expiry.reminded).toBe(1);
  });
});
