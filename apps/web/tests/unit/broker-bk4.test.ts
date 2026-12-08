import { OCT_CASES } from "@payroll/demo-data";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { INITIAL, reduce } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import { checkAll, payeeStatements } from
  "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";
import { withCommission } from "../../src/broker-paycom/headline";
import { linesOf } from "../../src/broker-paycom/model";
import { extrasWithCommission } from "../../src/broker-paycom/extras";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildCostSource } from "../../src/reports/cost/source";
import { buildPlanningSource } from "../../src/reports/planning/source";
import { buildAuditData } from "../../src/reports/inspection/data";
import { auditWithCommission, costWithCommission, planningWithCommission }
  from "../../src/broker-paycom/views";
import { moreWithCommission } from "../../src/broker-paycom/more";
import { reportsWithCommission } from "../../src/broker-paycom/reports";
import { applyCommission } from "../../src/broker-paycom/run";
import { payWithCommission } from "../../src/broker-paycom/runs";
import { beforeCommission } from "../../src/broker-paycom/server";
import { slipWith } from "../../src/broker-paycom/slip";
import { accountPanel, checkedLine, downloadedUnissued, heldNote,
  issuerNote, notesLine, notesSub, notesTitle, recordNote } from
  "../../src/broker-paycom/runwords";
import { maskMoney } from "../../src/ui/mask";
import { buildMoreSource } from "../../src/reports/more/source";
import { buildReportsSource } from "../../src/reports/source";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const book = brokerBook();
const checks = checkAll(book, {});
const lines = linesOf(book, checks);
const stamp = { by: "emp-025", role: "hr", on: "2026-10-27" };
const ADDED = reduce({ ...INITIAL }, { type: "bpc-add", month: "2026-10",
  lines, stamp }).brokerPayCom.added!;
const C = 754_744n;

/** Everything the broker company shows for the October run, before. */
const broker = () => {
  setTenantConfig(config("sahra"));
  const data = buildDemoSource().at({});
  const run = buildRunSource().at({});
  return { data, run, runC: applyCommission(run, ADDED.lines),
    dataC: withCommission(data, ADDED) };
};
const SEP = "2026-09";
const OCT = "2026-10";

describe("every reader of the October run reads the one run", () => {
  it("the run itself moves by exactly the commission", () => {
    const { run, runC } = broker();
    expect(runC.totals.net - run.totals.net).toBe(C);
    expect(runC.totals.gross - run.totals.gross).toBe(C);
    expect(runC.totals.deductions).toBe(run.totals.deductions);
  });

  it("the headline (Home, Check, Sign-off, Pay) is the run", () => {
    const { runC, dataC } = broker();
    const h = dataC.headline();
    expect(h.netTotalFils).toBe(runC.totals.net);
    expect(h.grossTotalFils).toBe(runC.totals.gross);
    expect(h.sifTotalFils).toBe(runC.file.total);
    // Net is the file plus what is held out, as the Sign-off says.
    expect(h.sifTotalFils + h.heldNetFils).toBe(h.netTotalFils);
  });

  it("a person held out keeps their commission in the held pay", () => {
    const { data } = broker();
    const one = [{ ...ADDED.lines[0]!, employeeId: data.heldIds()[0]! }];
    const held = withCommission(data, { ...ADDED, lines: one }).headline();
    const was = data.headline();
    const add = BigInt(one[0]!.amount);
    expect(held.netTotalFils - was.netTotalFils).toBe(add);
    expect(held.sifTotalFils).toBe(was.sifTotalFils);
    expect(held.heldNetFils - was.heldNetFils).toBe(add);
  });

  it("every payslip is the run's row, and its workings add up", () => {
    const { runC, dataC } = broker();
    for (const p of runC.people) {
      const slip = dataC.people.payslip(p.id)!;
      expect(slip.netFils, p.id).toBe(p.net);
      expect(slip.grossFils, p.id).toBe(p.gross);
      const net = dataC.people.explain(slip.id, slip.netTraceId, "Net",
        "en");
      expect(net.result.value).toEqual({ kind: "money", fils: p.net });
      expect(contractProblems(net), p.id).toEqual([]);
    }
    // The first of the five (their person comes from the slot table).
    const one = lines[0]!;
    const slip = dataC.people.payslip(one.employeeId)!;
    // Every line of the slip opens a working, the Commission line too.
    for (const l of slip.lines) {
      const e = dataC.people.explain(slip.id, l.traceId, l.engineLabel,
        "en");
      expect(e.result.value, l.engineLabel).toBeDefined();
    }
    expect(slip.lines.at(-1)).toMatchObject({ engineLabel: "Commission",
      amountFils: BigInt(one.amount) });
    expect(slip.netFils - broker().data.people.payslip(one.employeeId)!
      .netFils).toBe(BigInt(one.amount));
  });

  it("the bank reconciliation expects and shows the same pay", () => {
    const { data, dataC, runC } = broker();
    const was = data.recon.tie(OCT);
    const now = dataC.recon.tie(OCT);
    expect(now.net).toBe(runC.totals.net);
    expect(now.file).toBe(runC.file.total);
    // The file moves by the commission of those in it; whoever is held
    // out keeps theirs in the held pay, so net is still file plus held.
    const inFile = now.file - was.file;
    expect(now.net - now.file).toBe(was.net - was.file + C - inFile);
    expect(dataC.headline().heldNetFils - data.headline().heldNetFils)
      .toBe(C - inFile);
    expect(now.expected - was.expected).toBe(inFile);
    const control = dataC.recon.expected(OCT)
      .find((x) => x.kind === "salary-file")!;
    expect(control.amount).toBe(runC.file.total);
    // The bank's debit for the file is the file's total.
    const debit = dataC.recon.statement(OCT).lines
      .find((l) => l.ourRef === control.ourRef && l.direction === "debit")!;
    expect(debit.amount).toBe(runC.file.total);
    // The same exceptions as before: nothing new is unexplained.
    const r = (d: typeof data) => d.recon.reconcile(OCT,
      { resolutions: {}, manual: {}, rules: [] });
    expect(r(dataC).counts).toEqual(r(data).counts);
    expect(r(dataC).totals.expected - r(data).totals.expected).toBe(inFile);
    // The person whose credit the bank sends back is owed their whole
    // pay, commission too: that open exception grows by exactly it.
    const back = lines.find((l) => l.employeeId === OCT_CASES.returned);
    expect(r(dataC).totals.unexplained - r(data).totals.unexplained)
      .toBe(back === undefined ? 0n : BigInt(back.amount));
    // September is not touched.
    expect(dataC.recon.tie(SEP)).toEqual(data.recon.tie(SEP));
  });

  it("the Trend and Variance reports and the year's gross", () => {
    const { runC } = broker();
    const src = buildReportsSource();
    const on = reportsWithCommission(src, ADDED, (id) => id);
    const row = on.months.find((m) => m.month === OCT)!;
    expect(row.gross).toBe(runC.totals.gross);
    expect(row.net).toBe(runC.totals.net);
    expect(row.gross - src.months.find((m) => m.month === OCT)!.gross)
      .toBe(C);
    expect(on.grossTotal - src.grossTotal).toBe(C);
    const v = on.variance(OCT, SEP);
    const sep = on.months.find((m) => m.month === SEP)!;
    expect(v.grossNow).toBe(runC.totals.gross);
    expect(v.grossChange).toBe(runC.totals.gross - sep.gross);
    expect(v.drivers.reduce((n, d) => n + d.amount, 0n))
      .toBe(v.grossChange);
    expect(v.explanation.result.value).toEqual({ kind: "money",
      fils: v.grossChange });
    for (const e of [v.explanation, ...Object.values(v.driverExplain),
      on.explain[`trend:${OCT}`]!, on.explain[`trend-net:${OCT}`]!,
      on.explain["trend:total"]!]) {
      expect(contractProblems(e), e.id).toEqual([]);
    }
    expect(on.explain[`trend:${OCT}`]!.result.value).toEqual({
      kind: "money", fils: runC.totals.gross });
  });

  it("the owner brief and board pack carry it", () => {
    const { runC, dataC } = broker();
    const src = buildMoreSource();
    const on = moreWithCommission(src, ADDED, dataC);
    const row = (m: string) => on.board.rows.find((r) => r.measure === m)!;
    expect(row("October gross pay").amount).toBe(runC.totals.gross);
    expect(row("October net pay").amount).toBe(runC.totals.net);
    expect(on.board.ytdGross - src.board.ytdGross).toBe(C);
    expect(on.brief.items.find((i) => i.id === "net")!.amount)
      .toBe(runC.totals.net);
    on.boardExplain.forEach((e, i) => {
      if (e !== undefined) {
        expect(contractProblems(e), on.board.rows[i]!.measure).toEqual([]);
      }
    });
  });

  it("the run list's October record and the departments", () => {
    const { runC, dataC } = broker();
    const pay = buildPayView();
    const on = payWithCommission(pay, ADDED);
    const oct = on.runs.find((r) => !r.paid)!;
    expect(oct.gross).toBe(runC.totals.gross);
    expect(oct.net).toBe(runC.totals.net);
    expect(oct.slips.reduce((n, x) => n + x.net, 0n)).toBe(oct.net);
    for (const e of [oct.explanation, oct.grossExplanation,
      oct.changeExplanation!]) expect(contractProblems(e)).toEqual([]);
    expect(on.runs.filter((r) => r.paid))
      .toEqual(pay.runs.filter((r) => r.paid));
    // Departments add up to the run's gross, as they did before.
    const sum = (d: typeof dataC) => d.departments()
      .reduce((n, x) => n + x.costFils, 0n);
    expect(sum(dataC) - sum(broker().data)).toBe(C);
    expect(sum(dataC)).toBe(runC.totals.gross);
    for (const d of dataC.departments()) {
      const e = runC.explain[`dept-cost:${d.id}`];
      if (e !== undefined) {
        expect(e.result.value, d.id).toEqual({ kind: "money",
          fils: d.costFils });
      }
    }
  });

  it("the file, held and file workings follow the run", () => {
    const { runC } = broker();
    const total = (id: string): bigint => {
      const v = runC.explain[id]!.result.value;
      return v.kind === "money" ? v.fils : 0n;
    };
    expect(total("run:file")).toBe(runC.file.total);
    expect(total("run:net")).toBe(runC.totals.net);
    expect(total("run:file") + total("run:held")).toBe(runC.totals.net);
    for (const id of ["run:file", "run:held", "run:net", "run:gross"]) {
      expect(contractProblems(runC.explain[id]!), id).toEqual([]);
    }
  });

  it("the server check compares the run as it was before commission", () => {
    const { run, runC } = broker();
    const was = beforeCommission(runC, ADDED);
    expect(was.net).toBe(run.totals.net);
    expect(was.people.map((p) => p.net))
      .toEqual(run.people.map((p) => p.net));
    expect(beforeCommission(run, null).net).toBe(run.totals.net);
  });
});

describe("the bank is the same object with no commission", () => {
  it("nothing reads anything different", () => {
    setTenantConfig(config("zarqan"));
    const data = buildDemoSource().at({});
    const run = buildRunSource().at({});
    expect(withCommission(data, null)).toBe(data);
    expect(applyCommission(run, null)).toBe(run);
    const src = buildReportsSource();
    expect(reportsWithCommission(src, null, (id) => id)).toBe(src);
    const more = buildMoreSource();
    expect(moreWithCommission(more, null, data)).toBe(more);
    const pay = buildPayView();
    expect(payWithCommission(pay, null)).toBe(pay);
    expect(beforeCommission(run, null).net).toBe(run.totals.net);
    expect(run.totals.net).toBe(93_373_094n);
    expect(run.totals.gross).toBe(93_868_094n);
    const slip = data.people.payslip("emp-008")!;
    expect(slipWith(slip, undefined)).toBe(slip);
  });
});

describe("the payroll tools and the cost views read the same run", () => {
  const OCTL = "Oct 2026";

  it("elements, journal, analysis and what-if", () => {
    const { runC, dataC } = broker();
    const x = buildExtrasSource();
    const on = extrasWithCommission(x, ADDED, dataC);
    expect(on.elements.earningsOctober).toBe(runC.totals.gross);
    const row = on.elements.rows.find((r) => r.code === "commission")!;
    expect(row.october).toBe(754_744n);
    expect(contractProblems(on.elementsExplain)).toEqual([]);
    const j = on.journal({});
    expect(j.debits).toBe(runC.totals.gross);
    expect(j.credits).toBe(runC.totals.gross);
    expect(j.lines.filter((l) => l.side === "debit")
      .reduce((n, l) => n + l.amount, 0n)).toBe(j.debits);
    expect(j.lines.filter((l) => l.side === "credit")
      .reduce((n, l) => n + l.amount, 0n)).toBe(j.credits);
    const pay = on.analyse("payroll", "month", "gross").rows
      .find((r) => r.label === OCTL)!;
    expect(pay.value).toBe(runC.totals.gross);
    const net = on.analyse("payroll", "month", "net").rows
      .find((r) => r.label === OCTL)!;
    expect(net.value).toBe(runC.totals.net);
    const w = on.whatIf({ employeeId: "emp-001" }, {});
    expect(w.run.before.gross).toBe(runC.totals.gross);
    expect(w.run.before.net).toBe(runC.totals.net);
    expect(w.run.before.inFile).toBe(runC.file.total);
  });

  it("employer cost, budget and the inspection register", () => {
    const { runC, dataC } = broker();
    const cost = costWithCommission(buildCostSource(), ADDED, dataC);
    expect(cost.cost.gross).toBe(runC.totals.gross);
    expect(cost.cost.byDepartment.reduce((n, d) => n + d.gross, 0n))
      .toBe(runC.totals.gross);
    expect(cost.cost.partialTotal).toBe(cost.cost.gross +
      cost.cost.employerComputed);
    expect(contractProblems(cost.costExplain)).toEqual([]);
    const plan = planningWithCommission(buildPlanningSource(), ADDED,
      dataC).budget;
    const oct = plan.total.months.find((m) => m.kind === "actual" &&
      m.label === OCTL)!;
    expect(oct.amount).toBe(runC.totals.gross);
    expect(plan.rows.reduce((n, r) => n + r.months.find((m) =>
      m.label === OCTL)!.amount, 0n)).toBe(oct.amount);
    const b = plan.bridge[0]!;
    expect(b.drivers.reduce((n, d) => n + d.amount, 0n))
      .toBe(b.toAmount - b.fromAmount);
    const a = auditWithCommission(buildAuditData(), ADDED, dataC);
    const reg = a.packs["2026-10"]!.register;
    expect(reg.gross).toBe(runC.totals.gross);
    expect(reg.net).toBe(runC.totals.net);
    expect(reg.lines.reduce((n, l) => n + l.net, 0n)).toBe(reg.net);
  });

  it("the bank reads the same objects", () => {
    setTenantConfig(config("zarqan"));
    const data = buildDemoSource().at({});
    const x = buildExtrasSource();
    expect(extrasWithCommission(x, null, data)).toBe(x);
    const c = buildCostSource();
    expect(costWithCommission(c, null, data)).toBe(c);
    const p = buildPlanningSource();
    expect(planningWithCommission(p, null, data)).toBe(p);
    const a = buildAuditData();
    expect(auditWithCommission(a, null, data)).toBe(a);
  });
});

describe("Hide amounts masks the reason lines", () => {
  it("the commission reason carries no figure when masked", () => {
    const { runC } = broker();
    const p = runC.people.find((x) => x.id === "emp-007")!;
    const text = p.reasons.join("; ");
    expect(text).toContain("1,611.59");
    expect(maskMoney(text)).not.toMatch(/\d{1,3}(,\d{3})*\.\d\d/);
    expect(maskMoney(text)).toContain("Commission from October");
  });
});

describe("HR reads a person's split lines on the card", () => {
  it("each person's lines add up to the commission on their line", () => {
    const payees = payeeStatements(book, checks);
    for (const l of lines) {
      const mine = payees.find((p) => p.payee === l.slot)!;
      expect(mine.lines.length).toBe(l.lines);
      expect(mine.lines.reduce((n, x) => n + x.share, 0n))
        .toBe(BigInt(l.amount));
    }
  });
});

describe("the pay run's wording is the broker's alone", () => {
  const bank = "the bank's own words";
  const all = (): string[] => [notesLine(bank, 2), checkedLine(bank),
    notesTitle(bank), notesSub(bank, 2), heldNote(bank, 1),
    accountPanel(bank), downloadedUnissued(bank, "10:00", false),
    issuerNote(bank), recordNote(bank)];

  it("the bank reads exactly what it read", () => {
    setTenantConfig(config("zarqan"));
    expect(all().every((x) => x === bank)).toBe(true);
  });

  it("the broker reads its own, with one meaning for each word", () => {
    setTenantConfig(config("sahra"));
    const words = all();
    expect(words.every((x) => x !== bank)).toBe(true);
    expect(heldNote(bank, 1)).toContain("held out of the file");
    expect(notesLine(bank, 6)).toBe("6 notes are open on the run.");
    expect(notesLine(bank, 0)).toBe("No notes are open on the run.");
    expect(checkedLine(bank)).toContain("Finance has already checked");
    expect(issuerNote(bank)).toContain("HR issues the file");
    // A file that was issued keeps the plain word, whichever company.
    expect(downloadedUnissued(bank, "10:00", true)).toBe(bank);
    expect(words.join(" ")).not.toMatch(/approved/i);
  });
});
