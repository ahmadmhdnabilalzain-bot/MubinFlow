import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import { checkAll } from "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";
import { commissionInFile, filsOfFileText } from
  "../../src/broker-paycom/file";
import { withCommission } from "../../src/broker-paycom/headline";
import { linesOf, SLOT_PERSON } from "../../src/broker-paycom/model";
import { PAY_SLOTS } from "../../src/broker-paycom/model";
import { applyCommission } from "../../src/broker-paycom/run";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const book = brokerBook();
const lines = linesOf(book, checkAll(book, {}));
const stamp = { by: "emp-025", role: "hr", on: "2026-10-27" };
const added = (): DemoState => reduce({ ...INITIAL }, { type: "bpc-add",
  month: "2026-10", lines, stamp });
const undone = (): DemoState => reduce(added(), { type: "bpc-undo" });

const COMMISSION = 754_744n;
// The pinned split per slot; the person comes from the one slot table
// (broker-book/staff.ts, SL1), so the amounts stay and only who moves.
const BY_SLOT = { "PR-01": 236_364n, "PR-02": 183_050n,
  "PR-03": 161_159n, "AH-01": 81_400n, "AH-02": 92_771n } as const;
const PINNED: Record<string, bigint> = Object.fromEntries(
  Object.entries(BY_SLOT).map(([slot, f]) =>
    [SLOT_PERSON(slot as keyof typeof BY_SLOT), f]));

/** The file's salary lines: name-less, by the person's own number. */
const edr = (text: string): string[][] => text.split(/\r?\n/)
  .filter((l) => l.startsWith("EDR,")).map((l) => l.split(","));
const scr = (text: string): string[] => text.split(/\r?\n/)
  .find((l) => l.startsWith("SCR,"))!.split(",");

describe("the bank's salary file does not move", () => {
  it("is the same string and the same object with no commission", () => {
    setTenantConfig(config("zarqan"));
    const d = buildRunSource().at({});
    const text = d.file.text;
    expect(applyCommission(d, null)).toBe(d);
    expect(applyCommission(d, [])).toBe(d);
    expect(applyCommission(d, null).file.text).toBe(text);
    // Pinned: the bank's control line and headline, as they are today.
    expect(scr(text)[7]).toBe("908430.94");
    expect(text.split(/\r?\n/)).toHaveLength(62);
    expect(d.totals.net).toBe(93_373_094n);
    expect(d.totals.gross).toBe(93_868_094n);
    expect(d.file.total).toBe(90_843_094n);
  });

  it("the headline is the same object, figures unchanged", () => {
    setTenantConfig(config("zarqan"));
    const data = buildDemoSource().at({});
    expect(withCommission(data, null)).toBe(data);
    const h = withCommission(data, null).headline();
    expect(h.netTotalFils).toBe(93_373_094n);
    expect(h.grossTotalFils).toBe(93_868_094n);
  });

  it("the state key is empty until commission is added", () => {
    expect(INITIAL.brokerPayCom?.added ?? null).toBeNull();
  });
});

describe("the broker's salary file after commission", () => {
  const before = () => {
    setTenantConfig(config("sahra"));
    return buildRunSource().at({});
  };

  it("each of the five lines carries their net with commission", () => {
    const d = before();
    const e = applyCommission(d, added().brokerPayCom.added!.lines);
    const was = new Map(edr(d.file.text).map((f) => [f[1]!, f]));
    const now = edr(e.file.text);
    expect(now).toHaveLength(was.size);
    let moved = 0;
    for (const person of Object.keys(PINNED)) {
      const p = e.people.find((x) => x.id === person)!;
      const rec = e.file.records.find((r) => r.name === p.name)!;
      const old = d.file.records.find((r) => r.name === p.name)!;
      expect(rec.total - old.total, person).toBe(PINNED[person]);
      // The line's text and the readable record say the same.
      const f = e.file.text.split(/\r?\n/)[rec.line - 1]!.split(",");
      expect(f[0]).toBe("EDR");
      expect(filsOfFileText(f[7]!) + filsOfFileText(f[8]!)).toBe(rec.total);
      moved += 1;
    }
    expect(moved).toBe(5);
    // Nobody else's line moved.
    const same = now.filter((f, i) => f.join(",") ===
      [...was.values()][i]!.join(","));
    expect(same).toHaveLength(now.length - 5);
  });

  it("the total moves by the commission, the line count does not", () => {
    const d = before();
    const l = added().brokerPayCom.added!.lines;
    const e = applyCommission(d, l);
    expect(commissionInFile(d.people, l)).toBe(COMMISSION);
    expect(e.file.total - d.file.total).toBe(COMMISSION);
    expect(e.file.text.split(/\r?\n/)).toHaveLength(
      d.file.text.split(/\r?\n/).length);
    expect(e.file.lines).toEqual(d.file.lines);
    expect(e.file.people).toBe(d.file.people);
    // The control line, the readable total and the lines add up.
    expect(filsOfFileText(scr(e.file.text)[7]!)).toBe(e.file.total);
    const sum = edr(e.file.text).reduce((n, f) => n + filsOfFileText(f[7]!)
      + filsOfFileText(f[8]!), 0n);
    expect(sum).toBe(e.file.total);
    expect(e.register[0]!.total).toBe(e.file.total);
  });

  it("file plus what is held out is the run's net, 944,350.95", () => {
    const d = before();
    const e = applyCommission(d, added().brokerPayCom.added!.lines);
    const held = e.people.filter((p) => !p.inFile)
      .reduce((n, p) => n + p.net, 0n);
    expect(e.totals.net).toBe(94_435_095n);
    expect(e.file.total + held).toBe(e.totals.net);
  });

  it("the headline says what the run and the file say", () => {
    setTenantConfig(config("sahra"));
    const run = buildRunSource().at({});
    const l = added().brokerPayCom.added!;
    const e = applyCommission(run, l.lines);
    const data = buildDemoSource().at({});
    const h = withCommission(data, l).headline();
    expect(h.netTotalFils).toBe(e.totals.net);
    expect(h.grossTotalFils).toBe(e.totals.gross);
    expect(h.sifTotalFils).toBe(e.file.total);
    expect(h.sifPeople).toBe(e.file.people);
    expect(withCommission(data, l)).toBe(withCommission(data, l));
  });

  it("a person held out is not in the file", () => {
    const d = before();
    const held = d.people.find((p) => !p.inFile)!;
    const l = [{ slot: "PR-01" as const, employeeId: held.id,
      amount: 100_000, lines: 1 }];
    const e = applyCommission(d, l);
    expect(e.file).toBe(d.file);
    expect(e.file.text).toBe(d.file.text);
  });

  it("undo returns the file to the run without commission", () => {
    const d = before();
    const on = added().brokerPayCom.added;
    expect(applyCommission(d, on!.lines).file.text).not.toBe(d.file.text);
    const off = undone().brokerPayCom.added;
    expect(off).toBeNull();
    const back = applyCommission(d, off === null ? null : off.lines);
    expect(back).toBe(d);
    expect(back.file.text).toBe(d.file.text);
    expect(withCommission(buildDemoSource().at({}), off).headline()
      .netTotalFils).toBe(d.totals.net);
  });

  it("the five people are the pay lines' people", () => {
    expect(PAY_SLOTS.map((x) => SLOT_PERSON(x)).sort())
      .toEqual(Object.keys(PINNED).sort());
  });
});
