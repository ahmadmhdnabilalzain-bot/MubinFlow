import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { factsOf } from "../../src/home/broker/facts";
import { inboxSeatOf, nextSunday, type InboxSeat }
  from "../../src/home/broker/inbox";
import { inboxNotes, inboxNotices, inboxTasks }
  from "../../src/home/inbox/model";
import { mayOpen } from "../../src/nav/registry";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * The broker's own tasks, bell and notices (B1): with the broker
 * company active the bank fixture's items are gone and the broker's
 * are present; with the bank active the lists are the data's own.
 */
const d = buildDemoData();
const SEATS: [InboxSeat, Role, string[]][] = [
  ["gm", "gm", []], ["manager", "manager", []],
  ["handler", "employee", []],
  ["back-office", "employee", ["finance_officer"]],
  ["hr", "hr", []], ["it", "it", []]];
const as = (role: Role, seatGrants: string[]): DemoState =>
  ({ ...INITIAL, role, seatGrants: seatGrants as never });
const broker = (): void => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error("sahra pack");
  setTenantConfig(r.config);
};
const read = (s: DemoState) => [...inboxTasks(d, s).map((x) => x.title),
  ...inboxNotes(d, s).map((x) => x.title),
  ...inboxNotices(d, s).map((x) => x.title)];
const BANK = new RegExp(["requisition", "purchase order", "salary date",
  "leaves the bank", "settlement", "budget change", "self-assessment",
  "hiring request", "expense claim", "traffic fine", "Emirati"]
  .join("|"), "i");

afterEach(() => setTenantConfig(null));

describe("the broker's tasks, bell and notices", () => {
  it("no bank item is left for any seat", () => {
    broker();
    for (const [, role, g] of SEATS) {
      expect(read(as(role, g)).filter((t) => BANK.test(t))).toEqual([]);
    }
  });

  it("each seat has its own broker items", () => {
    broker();
    const t = (role: Role, g: string[]): string =>
      inboxTasks(d, as(role, g)).map((x) => x.title).join("\n");
    expect(t("gm", [])).toMatch(/renewals? due in 15 days/);
    expect(t("gm", [])).toMatch(/Chase overdue premiums/);
    expect(t("gm", [])).toMatch(/past the insurer follow-up target/);
    expect(t("gm", [])).toMatch(/Sign off commission: \d+ mismatch/);
    expect(t("gm", [])).toMatch(/New producer starting on Sunday/);
    expect(t("manager", [])).toMatch(/Place the cover: .* accepted/);
    expect(t("manager", [])).toMatch(/Leave request from an account handler/);
    expect(t("employee", ["finance_officer"]))
      .toMatch(/Chase overdue premiums/);
    expect(t("employee", ["finance_officer"]))
      .toMatch(/Invoice the group medical \d+ endorsements?/);
    expect(t("hr", [])).toMatch(/Leave request from an account handler/);
    expect(t("it", [])).toMatch(/Set up access for the new producer/);
    expect(inboxNotices(d, as("gm", [])).map((n) => n.title))
      .toContain("Renewals due in the next 15 days");
  });

  it("the bell carries the urgent rows and agrees with the To-do", () => {
    broker();
    const s = as("gm", []);
    const todo = new Set(inboxTasks(d, s).map((x) => x.title));
    const bell = inboxNotes(d, s).filter((n) =>
      n.id.startsWith("brk-note:"));
    expect(bell.length).toBeGreaterThan(0);
    expect(bell.every((n) => todo.has(n.title))).toBe(true);
  });

  it("every item opens a page its seat may open", () => {
    broker();
    for (const [, role, g] of SEATS) {
      const s = as(role, g);
      const hrefs = [...inboxTasks(d, s).map((x) => x.href),
        ...inboxNotes(d, s).map((x) => x.href),
        ...inboxNotices(d, s).flatMap((x) => x.related === null ? []
          : [x.related.href])];
      expect(hrefs.length).toBeGreaterThan(0);
      for (const h of hrefs) {
        const [section = "", ...rest] = h.replace(/^#\//, "").split("/");
        expect(h).toMatch(/^#\//);
        expect(mayOpen(role, { section: section as never, rest }))
          .toBe(true);
      }
    }
  });

  it("holds no amount, no 'approved' and no bank word", () => {
    broker();
    for (const [, role, g] of SEATS) {
      const s = as(role, g);
      const text = [...inboxTasks(d, s).flatMap((x) => [x.title, x.detail]),
        ...inboxNotes(d, s).flatMap((x) => [x.title, x.body]),
        ...inboxNotices(d, s).flatMap((x) => [x.title, x.body])].join("\n");
      expect(text).not.toMatch(/\bapproved\b/i);
      expect(text).not.toMatch(/AED|\d,\d{3}/);
      expect(text).not.toMatch(/\bbank\b/i);
    }
  });

  it("the figures are the Home's own", () => {
    broker();
    const f = factsOf(as("gm", []));
    const t = inboxTasks(d, as("gm", [])).map((x) => x.title).join("\n");
    expect(t).toContain(`${f.windows.d15} renewals due in 15 days`);
  });

  it("the seat follows the role and the finance grants", () => {
    expect(inboxSeatOf({ role: "employee", seatGrants: ["accountant"] }))
      .toBe("back-office");
    expect(inboxSeatOf({ role: "employee", seatGrants: [] }))
      .toBe("handler");
  });

  it("the new producer starts on the next Sunday", () => {
    expect(nextSunday("2026-10-26")).toBe("2026-11-01");
    expect(nextSunday("2026-11-01")).toBe("2026-11-08");
    expect(nextSunday("2026-10-31")).toBe("2026-11-01");
  });
});

describe("the staff chat", () => {
  const texts = (): string => d.messages.seed().messages
    .map((m) => m.text).join("\n");

  it("reads as a broker office, not a bank", () => {
    broker();
    expect(texts()).not.toMatch(/payments desk|Branch teams/);
    expect(texts()).toMatch(/claims desk opens at 08:00/);
    expect(texts()).toMatch(/both offices close at 13:00/);
  });

  it("the bank's chat is the seed's own", () => {
    setTenantConfig(null);
    expect(texts()).toMatch(/payments desk opens at 08:00/);
    expect(texts()).toMatch(/Branch teams: on the National Day eve/);
  });

  it("the broker bell keeps the staff chat's notes", () => {
    broker();
    expect(inboxNotes(d, as("manager", [])).map((n) => n.href)
      .some((h) => h.startsWith("#/messages"))).toBe(true);
  });
});

describe("the bank's lists are unchanged", () => {
  it("tasks, bell and notices are the fixture's, with bank items", () => {
    setTenantConfig(null);
    const gm = as("gm", []);
    expect(inboxTasks(d, gm).map((x) => x.title))
      .toContain("Sign off the hiring request for Client checks analyst");
    expect(inboxNotices(d, gm).map((x) => x.title))
      .toEqual(d.home.notices("gm").map((x) => x.title));
    expect(inboxNotices(d, gm).map((x) => x.title))
      .toContain("October salary date and cut-off");
    const mgr = as("manager", []);
    expect(inboxTasks(d, mgr).map((x) => x.title))
      .toContain("Sign off a requisition: REQ-0002");
    expect(inboxNotes(d, gm).map((x) => x.title).join("\n"))
      .not.toMatch(/follow-up target/);
  });
});
