import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState } from
  "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger, type Journal } from
  "../../src/ledger/derive";
import { payLinesOf, sourcesOf } from "../../src/ledger/sources";
import type { LedgerDraftEvent } from "../../src/ledger/state";
import { checkAll } from "../../src/broker-commission/model";
import { brokerBook } from "../../src/broker-commission/source";
import { extrasWithCommission } from "../../src/broker-paycom/extras";
import { linesOf } from "../../src/broker-paycom/model";
import { withCommission } from "../../src/broker-paycom/headline";
import { payWithCommission } from "../../src/broker-paycom/runs";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * FX14: once commission is added, the pay file, 2110 and the clearing
 * journal read ONE run total (944,350.95). Marking the file paid clears
 * 2110 in full; 1090 and 1010 move by the same total; the trial still
 * balances; Home's tile and chart read the same October.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
afterEach(() => setTenantConfig(null));

const NET_BEFORE = 93_680_351n; // 936,803.51; the file 911,403.51
// is net less held pay, so the clearing is the file with IBANs fixed.
const NET_AFTER = 94_435_095n;
const COMMISSION = 754_744n;

// The broker's figures exist only once the tenant is set, so the
// sources are built per test, after setTenantConfig (the bank's own
// sources are another run).
type Ctx = { src: ReturnType<typeof buildDemoSource>;
  base: ReturnType<typeof buildExtrasSource>;
  pay: ReturnType<typeof buildPayView> };
let c: Ctx;
const open = (id: string): void => {
  setTenantConfig(config(id));
  c = { src: buildDemoSource(), base: buildExtrasSource(),
    pay: buildPayView() };
};
const lines = linesOf(brokerBook(), checkAll(brokerBook(), {}));
const stamp = { by: "emp-025", role: "hr", on: "2026-10-27" };
const added = (): DemoState => reduce({ ...INITIAL, role: "hr" },
  { type: "bpc-add", month: "2026-10", lines, stamp });

const run = (s: DemoState, ...as: Action[]): DemoState =>
  as.reduce((st, a) => {
    const next = reduce(st, a);
    const e = next === st ? null : auditFor(a, st, c.src.at(st.ibans));
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }, s);

/** The October run as HR leaves it: commission added, IBANs fixed,
 * signed off, the file marked as paid. */
function paidState(): { s: DemoState; x: ReturnType<typeof overlay> } {
  open("sahra");
  const d0 = c.src.at({});
  const hr = personFor(d0, "hr");
  const ids = [...d0.heldIds(), ...d0.badIbanIds()];
  const fixed = ids.reduce((st, id) => run(st, { type: "iban",
    employeeId: id, value: c.src.bankLetterIban(id) }), added());
  const signed = run(fixed, { type: "decide", id: runApprovalId(d0)!,
    verdict: "approve" });
  const x = overlay(signed);
  const seal = payLinesOf(x, signed.ibans);
  const paid = run(signed, { type: "ledger-log", event: { kind: "paid",
    run: "2026-10", seal, by: hr, on: "2026-10-27" } as LedgerDraftEvent });
  return { s: paid, x: overlay(paid) };
}
const overlay = (s: DemoState) => extrasWithCommission(c.base,
  s.brokerPayCom.added, c.src.at(s.ibans));

const journals = (s: DemoState, x: ReturnType<typeof overlay>): Journal[] =>
  buildLedger(sourcesOf(withCommission(c.src.at(s.ibans),
    s.brokerPayCom.added!), s, x, c.pay)).journals;
const bal = (j: Journal[], acct: string): bigint => j.flatMap((y) =>
  y.lines).filter((l) => l.account === acct).reduce((n, l) =>
  n + BigInt(l.debit) - BigInt(l.credit), 0n);

describe("the clearing journal pays what the file holds", () => {
  it("2110 is cleared in full, 1090 holds the whole file", () => {
    const { s, x } = paidState();
    const j = journals(s, x);
    expect(bal(j, "2110")).toBe(0n);
    expect(bal(j, "1090")).toBe(-NET_AFTER);
    const clear = j.find((y) => y.id === "auto:file:2026-10")!;
    const dr = clear.lines.filter((l) => l.account === "2110")
      .reduce((n, l) => n + BigInt(l.debit), 0n);
    expect(dr).toBe(NET_AFTER);
  });

  it("the file's clearing is the file's total, not the run before", () => {
    const { s, x } = paidState();
    const clear = journals(s, x).find((y) => y.id === "auto:file:2026-10")!;
    expect(BigInt(clear.total)).toBe(NET_AFTER);
    expect(BigInt(clear.total)).not.toBe(NET_BEFORE);
    expect(BigInt(clear.total) - NET_BEFORE).toBe(COMMISSION);
  });

  it("2110 holds the run once before the file is paid", () => {
    // The run's own journal does not carry the commission a second
    // time: signed off, 2110 owes the file's total, no more.
    open("sahra");
    const d0 = c.src.at({});
    const ids = [...d0.heldIds(), ...d0.badIbanIds()];
    const fixed = ids.reduce((st, id) => run(st, { type: "iban",
      employeeId: id, value: c.src.bankLetterIban(id) }), added());
    const signed = run(fixed, { type: "decide",
      id: runApprovalId(d0)!, verdict: "approve" });
    const j = journals(signed, overlay(signed));
    expect(bal(j, "2110")).toBe(-NET_AFTER);
    expect(j.some((y) => y.id === "auto:file:2026-10")).toBe(false);
  });

  it("the trial balance still balances", () => {
    const { s, x } = paidState();
    const j = journals(s, x);
    const all = j.flatMap((y) => y.lines);
    const debit = all.reduce((n, l) => n + BigInt(l.debit), 0n);
    const credit = all.reduce((n, l) => n + BigInt(l.credit), 0n);
    expect(debit).toBe(credit);
    expect(j.every((y) => y.lines.reduce((n, l) =>
      n + BigInt(l.debit) - BigInt(l.credit), 0n) === 0n)).toBe(true);
  });

  it("without commission the clearing is the run before: no change", () => {
    open("sahra");
    const d0 = c.src.at({});
    const hr = personFor(d0, "hr");
    const ids = [...d0.heldIds(), ...d0.badIbanIds()];
    const fixed = ids.reduce((st, id) => run(st, { type: "iban",
      employeeId: id, value: c.src.bankLetterIban(id) }),
    { ...INITIAL, role: "hr" } as DemoState);
    const signed = run(fixed, { type: "decide", id: runApprovalId(d0)!,
      verdict: "approve" });
    const paid = run(signed, { type: "ledger-log", event: { kind: "paid",
      run: "2026-10", seal: payLinesOf(c.base, signed.ibans), by: hr,
      on: "2026-10-27" } as LedgerDraftEvent });
    const j = buildLedger(sourcesOf(c.src.at(paid.ibans), paid, c.base, c.pay))
      .journals;
    expect(bal(j, "2110")).toBe(0n);
    expect(BigInt(j.find((y) => y.id === "auto:file:2026-10")!.total))
      .toBe(NET_BEFORE);
  });
});

describe("Home's tile and chart read one October", () => {
  it("the chart's October and its change are the tile's total", () => {
    open("sahra");
    const s = added();
    const tile = withCommission(c.src.at({}), s.brokerPayCom.added!)
      .headline().netTotalFils;
    const runs = payWithCommission(c.pay, s.brokerPayCom.added).runs;
    const oct = runs.at(-1)!;
    const sep = runs.at(-2)!;
    expect(tile).toBe(NET_AFTER);
    expect(oct.net).toBe(NET_AFTER);
    expect(oct.change).toBe(NET_AFTER - sep.net);
  });

  it("the pay run's decision card shows the same net", () => {
    open("sahra");
    const s = added();
    const card = (d: ReturnType<typeof withCommission>) => d
      .approvalsInbox().find((a) => a.kind === "pay-run")!.amountFils;
    expect(card(c.src.at({}))).toBe(NET_BEFORE);
    expect(card(withCommission(c.src.at({}), s.brokerPayCom.added!)))
      .toBe(NET_AFTER);
  });
});
