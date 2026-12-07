import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { buildBrokerBook } from "../../src/broker-premiums/source";
import { booksOf, NO_PREM } from "../../src/broker-premiums/world";
import { releaseRule } from "../../src/broker-insurers/access";
import { bankFile, FILE_FIRST } from "../../src/broker-insurers/file";
import {
  accountsOf, commissionOn, openLinesOf, remitLines, remittanceFrom,
  type Remittance,
} from "../../src/broker-insurers/model";
import { remitHook, remittanceLines } from
  "../../src/broker-insurers/postings";
import { BKREMIT_INITIAL, reduceBkRemit, type BkRemitSlice } from
  "../../src/broker-insurers/state";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(async () => {
  const { setTenantConfig } = await import("../../src/tenant/tenant");
  setTenantConfig(null);
});

const books = booksOf(buildBrokerBook(), NO_PREM);
const lines = remitLines(books);
const stamp = { by: "p1", role: "finance_officer" as never,
  on: "2026-10-27" };

describe("remittance arithmetic", () => {
  // BK1F, corrected requirement: insurers pay commission on their
  // statements, so nothing is netted off a line. The line carries the
  // commission and VAT as a reference only.
  it("a line carries the commission as a reference, not a deduction",
    () => {
      expect(lines.length).toBeGreaterThan(20);
      for (const l of lines) {
        expect("net" in l, l.id).toBe(false);
        expect(l.commission, l.id).toBe(
          commissionOn(l.collected, l.rateBps).commission);
        expect(l.vat, l.id).toBe(
          commissionOn(l.collected, l.rateBps).vat);
      }
    });

  it("a fully paid invoice collects exactly its net premium", () => {
    const by = new Map<string, bigint>();
    for (const l of lines.filter((x) => x.kind === "receipt")) {
      by.set(l.policyNo, (by.get(l.policyNo) ?? 0n) + l.collected);
    }
    let checked = 0;
    for (const v of books.invoices) {
      const p = books.book.policies.find((q) => q.id === v.inv.policyId);
      if (p === undefined || v.inv.kind !== "premium" || v.credit ||
        v.owed !== 0n || v.paid !== v.inv.totalFils) continue;
      const onlyOne = books.invoices.filter((x) =>
        x.inv.policyId === p.id && x.inv.kind !== "broker_fee" &&
        !x.credit).length === 1;
      if (!onlyOne) continue;
      expect(by.get(p.policyNo), p.policyNo).toBe(v.inv.netFils);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(5);
  });

  it("commission follows the insurer's rate, VAT is 5%, in fils", () => {
    expect(commissionOn(fils(100_000n), 1200n))
      .toEqual({ commission: 12_000n, vat: 600n });
    // Negative (a credit): the same figures, negative.
    expect(commissionOn(fils(-100_000n), 1200n))
      .toEqual({ commission: -12_000n, vat: -600n });
    // Half up on the fil.
    expect(commissionOn(fils(1_001n), 650n).commission).toBe(65n);
  });

  // BK1F, corrected requirement: the premium is remitted in full.
  it("per insurer: to remit = collected - remitted", () => {
    const accounts = accountsOf(lines, []);
    expect(accounts.length).toBeGreaterThanOrEqual(3);
    for (const a of accounts) {
      expect(a.toRemit, a.insurer.id).toBe(a.collected - a.remitted);
      expect("kept" in a).toBe(false);
      expect("net" in a).toBe(false);
    }
  });

  it("a released remittance moves remitted, a prepared one does not", () => {
    const [a0] = accountsOf(lines, []).filter((a) => a.months.length > 0);
    expect(a0).toBeDefined();
    const ins = a0!.insurer.id;
    const month = a0!.months[0]!;
    const ls = openLinesOf(lines, [], ins, month);
    let s: BkRemitSlice = reduceBkRemit(BKREMIT_INITIAL, {
      type: "bkremit-prepare", insurerId: ins, month,
      figures: remittanceFrom(ls), stamp });
    expect(s.bkRemit.list).toHaveLength(1);
    const prepared = accountsOf(lines, s.bkRemit.list)
      .find((a) => a.insurer.id === ins)!;
    expect(prepared.remitted).toBe(a0!.remitted);
    expect(prepared.waiting).toBe(s.bkRemit.list[0]!.collected);
    expect(prepared.months).not.toContain(month);
    s = reduceBkRemit(s, { type: "bkremit-release", id: "rm-001",
      stamp: { ...stamp, by: "p2" } });
    const done = accountsOf(lines, s.bkRemit.list)
      .find((a) => a.insurer.id === ins)!;
    expect(done.remitted).toBe(a0!.remitted +
      s.bkRemit.list[0]!.collected);
    expect(done.toRemit).toBe(done.collected - done.remitted);
    expect(done.waiting).toBe(0n);
  });

  it("the same lines cannot be prepared twice", () => {
    const a = accountsOf(lines, []).find((x) => x.months.length > 0)!;
    const ls = openLinesOf(lines, [], a.insurer.id, a.months[0]!);
    const once = reduceBkRemit(BKREMIT_INITIAL, { type: "bkremit-prepare",
      insurerId: a.insurer.id, month: a.months[0]!,
      figures: remittanceFrom(ls), stamp });
    const twice = reduceBkRemit(once, { type: "bkremit-prepare",
      insurerId: a.insurer.id, month: a.months[0]!,
      figures: remittanceFrom(ls), stamp });
    expect(twice.bkRemit.list).toHaveLength(1);
    expect(openLinesOf(lines, once.bkRemit.list, a.insurer.id,
      a.months[0]!)).toEqual([]);
  });

  it("a released remittance cannot be taken back as prepared", () => {
    const a = accountsOf(lines, []).find((x) => x.months.length > 0)!;
    const ls = openLinesOf(lines, [], a.insurer.id, a.months[0]!);
    let s = reduceBkRemit(BKREMIT_INITIAL, { type: "bkremit-prepare",
      insurerId: a.insurer.id, month: a.months[0]!,
      figures: remittanceFrom(ls), stamp });
    s = reduceBkRemit(s, { type: "bkremit-release", id: "rm-001", stamp });
    expect(reduceBkRemit(s, { type: "bkremit-unprepare", id: "rm-001" })
      .bkRemit.list).toHaveLength(1);
    s = reduceBkRemit(s, { type: "bkremit-unrelease", id: "rm-001" });
    expect(reduceBkRemit(s, { type: "bkremit-unprepare", id: "rm-001" })
      .bkRemit.list).toHaveLength(0);
  });
});

describe("remittance journals", () => {
  const fig = (collected: bigint, rate: bigint) => {
    const { commission, vat } = commissionOn(fils(collected), rate);
    return { collected: fils(collected), commission, vat };
  };
  const balanced = (ls: { debit: bigint; credit: bigint }[]) =>
    ls.reduce((n, l) => n + l.debit, 0n) ===
    ls.reduce((n, l) => n + l.credit, 0n);

  it("balance to the fil, for receipts and for credits", () => {
    for (const c of [1n, 999n, 123_457n, 5_000_001n, -7_777n,
      -123_456_789n]) {
      for (const rate of [550n, 700n, 1250n]) {
        expect(balanced(remittanceLines(fig(c, rate))), `${c} ${rate}`)
          .toBe(true);
      }
    }
  });

  // BK1F, corrected requirement: a remittance is Dr 2010 / Cr 1010 and
  // nothing else (the insurer pays the commission on its statement).
  it("is Dr 2010 premium payable, Cr 1010 bank, the same amount", () => {
    expect(remittanceLines(fig(1_000_000n, 1200n))).toEqual([
      { account: "2010", debit: 1_000_000n, credit: 0n },
      { account: "1010", debit: 0n, credit: 1_000_000n }]);
    // A credit note: the sides swap and it still balances.
    expect(remittanceLines(fig(-7_777n, 1200n))).toEqual([
      { account: "2010", debit: 0n, credit: 7_777n },
      { account: "1010", debit: 7_777n, credit: 0n }]);
  });

  const src = buildDemoSource();
  const x = buildExtrasSource();
  const pay = buildPayView();
  const ledgerOf = (s: DemoState) =>
    buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
  const released: Remittance = { id: "rm-001", no: "REM-001",
    insurerId: "ins-najma", month: "2026-10", lineIds: [],
    ...fig(1_000_000n, 1200n), preparedBy: "p1", preparedOn: "2026-10-27",
    releasedBy: "p2", releasedOn: "2026-10-27" };

  it("only a released remittance posts, and only for a broker", async () => {
    const { setTenantConfig } = await import("../../src/tenant/tenant");
    setTenantConfig(config("sahra"));
    expect(remitHook({ bkRemit: { list: [{ ...released,
      releasedBy: null, releasedOn: null }] } })).toEqual([]);
    const posts = remitHook({ bkRemit: { list: [released] } });
    expect(posts).toHaveLength(1);
    expect(posts[0]!.id).toBe("broker:remit:rm-001");
    setTenantConfig(config("zarqan"));
    expect(remitHook({ bkRemit: { list: [released] } })).toEqual([]);
    const ids = ledgerOf({ ...INITIAL } as DemoState).journals
      .map((j) => j.id);
    expect(ids.filter((i) => i.startsWith("broker:"))).toEqual([]);
  });

  it("is a journal of the ledger, series RM, and it balances", async () => {
    const { setTenantConfig } = await import("../../src/tenant/tenant");
    setTenantConfig(config("sahra"));
    const s = { ...INITIAL, bkRemit: { list: [released] } } as DemoState;
    const j = ledgerOf(s).journals.find((q) =>
      q.id === "broker:remit:rm-001");
    expect(j).toBeDefined();
    expect(j!.source).toBe("broker-remittance");
    expect(j!.number.startsWith("RM-")).toBe(true);
    expect(j!.lines.reduce((n, l) => n + l.debit, 0n))
      .toBe(j!.lines.reduce((n, l) => n + l.credit, 0n));
  });
});

describe("release rule and the payment file", () => {
  const seat = (role: "gm" | "employee", g: string[]) =>
    ({ role, seatGrants: g, readOnly: false }) as never;

  it("the back office cannot release; the principal broker can", () => {
    const office = releaseRule(seat("employee", ["finance_officer"]),
      "p1", "p1", false);
    expect(office).toMatchObject({ show: true, enabled: false });
    expect(office.reason).toMatch(/principal broker/);
    expect(releaseRule(seat("gm", []), "p9", "p1", false))
      .toEqual({ show: true, enabled: true, reason: null });
  });

  it("nobody releases a remittance they prepared", () => {
    const r = releaseRule(seat("gm", []), "p1", "p1", false);
    expect(r.enabled).toBe(false);
    expect(r.reason).toMatch(/prepared/);
  });

  it("the file says it is a Demo and carries the full premium", () => {
    const f = bankFile({ id: "rm-001", no: "REM-001",
      insurerId: "ins-najma", month: "2026-10", lineIds: [],
      collected: fils(100_000n), commission: fils(12_000n),
      vat: fils(600n), preparedBy: "p1",
      preparedOn: "2026-10-27", releasedBy: null, releasedOn: null }, 3);
    expect(f.split("\n")[0]).toBe(FILE_FIRST);
    expect(f).toContain("Najma Demo Insurance");
    // Corrected requirement (BK1F): the full 1,000.00, not net of
    // commission (874.00 before).
    expect(f).toContain("1,000.00");
    expect(f).not.toContain("874.00");
  });
});
