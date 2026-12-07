import { afterEach, describe, expect, it } from "vitest";
import { activateWorkforce, deptLabel }
  from "@payroll/demo-data/workforce";
import { ENTITIES } from "../../src/demo/data/entities-group";
import { byWorkforce } from "../../src/demo/data/by-workforce";
import {
  CLIENTS, PROJECTS as BILLING,
} from "../../src/billing/seed";
import { SEED_BUDGETS, SEED_MONTHLY } from "../../src/budgets/seed";
import { SALES } from "../../src/demo-connectors/sales";
import { brokerStage } from "../../src/demo-connectors/sales-broker";
import {
  SEED_ARTICLES, SEED_CANNED, SEED_MESSAGES, SEED_QUEUES, SEED_TICKETS,
  SEED_VISITS,
} from "../../src/helpdesk/seed";
import { PROJECTS, TASKS } from "../../src/projects/seed";
import {
  BROKER_RECURRING_SEED, recurringSeed,
} from "../../src/books/recurring/seed";

/**
 * Broker edition, DB8: the app-side demo seeds read as a broker's while
 * the broker workforce is active, and the bank's are untouched. The
 * bank words that must be gone are the ones D0b listed for these files.
 */
const WHO = { name: "Sahra Demo Insurance Brokers",
  nameAr: "سحرة لوساطة التأمين التجريبية", emirate: "Dubai" };
const BANK_WORDS = new RegExp("\\b(banking|branch(es)?|teller|treasury|"
  + "deposit|cheque|loan|Zarqan)\\b", "i");
const text = (x: unknown): string => JSON.stringify(x);

afterEach(() => { activateWorkforce("default"); });

describe("byWorkforce", () => {
  it("is the bank's list until the broker is active", () => {
    const l = byWorkforce(["a", "b"], () => ["x"]);
    expect([...l]).toEqual(["a", "b"]);
    activateWorkforce("broker", WHO);
    expect([...l]).toEqual(["x"]);
    expect(l.map((v) => v.toUpperCase())).toEqual(["X"]);
    expect(l).toHaveLength(1);
    expect(Array.isArray(l)).toBe(true);
    expect(JSON.parse(JSON.stringify(l))).toEqual(["x"]);
    activateWorkforce("default");
    expect(l).toHaveLength(2);
  });
});

describe("the bank's seeds do not move", () => {
  it("keeps every Zarqan and bank word", () => {
    expect(ENTITIES[0]!.name.en).toBe("Zarqan Demo Bank");
    expect(ENTITIES).toHaveLength(4);
    expect(SEED_QUEUES[1]!.name.en).toBe("Digital banking support");
    expect(SEED_TICKETS).toHaveLength(17);
    expect(PROJECTS.find((p) => p.id === "pj-treasury")!.name.en)
      .toBe("Treasury process map");
    expect(TASKS.find((t) => t.id === "ptask-8")!.title)
      .toBe("Interview the treasury team");
    expect(SEED_MONTHLY.some((l) => l[0] === "Corporate banking"))
      .toBe(true);
    expect(recurringSeed()).not.toBe(BROKER_RECURRING_SEED);
  });
});

describe("the broker's seeds", () => {
  it("name the group, its letterheads and its payroll bank", () => {
    activateWorkforce("broker", WHO);
    const all = text(ENTITIES);
    expect(ENTITIES.map((e) => e.id)).toEqual(["e-bank", "e-digital",
      "e-gulf", "e-india"]);
    expect(ENTITIES[0]!.name.en).toBe(WHO.name);
    expect(all).toContain("Sahra Demo Digital Services FZ-LLC");
    expect(all).not.toMatch(/Zarqan|banking|Dubai Economy/i);
    for (const e of ENTITIES) {
      expect(e.name.en).toContain("Demo");
      expect(e.bank).toBe("Marina Demo Bank");
      expect(e.letterhead.email).toContain("demo");
    }
  });

  it("run a broker's service desk", () => {
    activateWorkforce("broker", WHO);
    expect(SEED_QUEUES.map((q) => q.name.en)).toEqual(["Client service",
      "Claims desk", "IT help", "HR help"]);
    expect(SEED_TICKETS).toHaveLength(17);
    expect(SEED_VISITS[0]!.note).toContain("badge printer");
    const desk = text([SEED_QUEUES, SEED_TICKETS, SEED_MESSAGES,
      SEED_CANNED, SEED_ARTICLES, SEED_VISITS]);
    expect(desk).not.toMatch(BANK_WORDS);
    expect(desk).not.toMatch(/online banking|cheque|statement for|"card/i);
    expect(desk).toContain("motor");
    expect(desk).toContain("claim");
    // Ids and times match the bank's rows, so every count agrees.
    expect(SEED_TICKETS.map((t) => t.id)).toEqual(
      Array.from({ length: 17 }, (_, i) => `tk-s${String(i + 1)}`));
    expect(SEED_MESSAGES.map((m) => m.id)[0]).toBe("msg-s1");
  });

  it("run client work, not treasury", () => {
    activateWorkforce("broker", WHO);
    // What a person reads (ids such as "prj-treasury-map" are keys).
    const work = text([PROJECTS.map((p) => p.name),
      TASKS.map((t) => t.title), CLIENTS.map((c) => c.name),
      BILLING.map((p) => p.name)]);
    expect(work).not.toMatch(BANK_WORDS);
    expect(PROJECTS.find((p) => p.id === "pj-treasury")!.name.en)
      .toBe("Claims process map");
    expect(BILLING.find((p) => p.id === "prj-treasury-map")!.name.en)
      .toBe("Claims process map");
    for (const c of CLIENTS) expect(c.name.en).toContain("Demo");
    expect(PROJECTS).toHaveLength(6);
    expect(TASKS).toHaveLength(27);
  });

  it("budget by the broker's own department names", () => {
    activateWorkforce("broker", WHO);
    const names = new Set(SEED_MONTHLY.map((l) => l[0]));
    expect(names.has("Retail and branches")).toBe(false);
    expect(names.has("Corporate banking")).toBe(false);
    expect(names.has(deptLabel("retail"))).toBe(true);
    expect(names.has(deptLabel("corp"))).toBe(true);
    expect(Object.keys(SEED_BUDGETS[0]!.cells).length)
      .toBe(SEED_MONTHLY.length);
  });

  it("sell motor and medical cover through the sales connector", () => {
    activateWorkforce("broker", WHO);
    const batch = SALES.fetch("2026-10-27");
    const rows = batch.kind === "opps" ? batch.rows : [];
    expect(rows).toHaveLength(6);
    expect(text(rows)).not.toMatch(/deposit|savings|payroll accounts/i);
    expect(rows.every((r) => r.name.includes("Demo"))).toBe(true);
  });

  it("read the first two stages as positions in the broker's pipeline",
    () => {
      const stages = ["lead-intake", "risk-assessment", "binding"];
      const row = { ext: "x", name: "n", value: 1, stage: "new",
        closeBy: "2027-01-01", owner: "gm" };
      expect(brokerStage(row, stages).stage).toBe("lead-intake");
      expect(brokerStage({ ...row, stage: "contacted" }, stages).stage)
        .toBe("risk-assessment");
      // A pipeline that has the id keeps it; an unknown stage is kept.
      expect(brokerStage(row, ["new", "x"]).stage).toBe("new");
      expect(brokerStage({ ...row, stage: "pending-review" }, stages)
        .stage).toBe("pending-review");
    });

  it("open with a licence and indemnity cover release", () => {
    activateWorkforce("broker", WHO);
    const ids = BROKER_RECURRING_SEED.map((e) =>
      (e as unknown as { template: { id: string } }).template.id);
    expect(ids).toContain("rt-seed-pi");
    expect(recurringSeed()).toBe(BROKER_RECURRING_SEED);
  });
});
