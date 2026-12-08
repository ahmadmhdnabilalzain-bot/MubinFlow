import { fils, mulDiv, type Fils } from "@payroll/engine";
import { seededRng } from "../rng";
import { addDays, diffDays, monthOf } from "./dates";
import { commissionRate } from "./home-online";
import { INSURERS, SPLIT_BPS } from "./reference";
import type {
  CommissionLine, CommissionSplit, Endorsement, ExpectedCommission,
  Insurer, InsurerStatement, Policy, StatementLine, StatementLineKind,
} from "./types";
import { BROKER_STATEMENT_MONTH, BROKER_TODAY } from "./types";
import { bpsOf, pad, SEED, sum } from "./util";

/**
 * Expected commission for every policy term (and endorsement or
 * cancellation that moved money), insurer statements for October with
 * deliberate mismatches, and producer splits.
 */

export const lineOf = (p: Policy): CommissionLine =>
  p.kind.startsWith("motor") ? "motor" : p.kind === "home" ? "home"
    : p.kind === "medical_group" ? "medical_group" : "medical_individual";

export function splitsFor(p: Policy, total: Fils): CommissionSplit[] {
  const prod = mulDiv(total, BigInt(SPLIT_BPS.producer), 10000n, "HALF_UP");
  const hand = mulDiv(total, BigInt(SPLIT_BPS.handler), 10000n, "HALF_UP");
  return [
    { payee: p.producer, bps: SPLIT_BPS.producer, fils: prod },
    { payee: p.handler, bps: SPLIT_BPS.handler, fils: hand },
    { payee: "HOUSE", bps: SPLIT_BPS.house,
      fils: fils(total - prod - hand) }];
}

export interface CommissionBlock {
  expectedCommissions: ExpectedCommission[];
  statements: InsurerStatement[];
}

export function buildCommissions(policies: readonly Policy[],
  endorsements: readonly Endorsement[]): CommissionBlock {
  const rng = seededRng(SEED.commissions);
  const insurer = (id: string): Insurer =>
    INSURERS.find((i) => i.id === id)!;
  const expected: ExpectedCommission[] = [];
  const push = (p: Policy, kind: StatementLineKind, month: string,
    basis: Fils, extra: Partial<ExpectedCommission> = {}): void => {
    const line = lineOf(p);
    const rate = commissionRate(insurer(p.insurerId), line);
    const total = bpsOf(basis, rate);
    expected.push({ id: `xc-${pad(expected.length + 1, 4)}`,
      policyId: p.id, policyNo: p.policyNo, insurerId: p.insurerId, line,
      kind, month, basisFils: basis, rateBps: rate, expectedFils: total,
      status: "received", splits: splitsFor(p, total), ...extra });
  };
  for (const p of policies) {
    if (p.id.endsWith("-prev")) continue;
    push(p, p.renewsPolicyId ? "renewal" : "new_business",
      monthOf(p.start), p.premiumFils);
    if (p.status === "cancelled" && p.cancelledOn) {
      const term = diffDays(p.start, p.end) + 1;
      const left = Math.max(0, diffDays(p.cancelledOn, p.end) + 1);
      const basis = mulDiv(p.premiumFils, BigInt(-left), BigInt(term),
        "HALF_UP");
      push(p, "clawback", monthOf(p.cancelledOn), basis);
    }
  }
  for (const e of endorsements) {
    const p = policies.find((x) => x.id === e.policyId)!;
    push(p, "endorsement", monthOf(e.effectiveOn), e.proRataFils,
      { endorsementId: e.id });
  }

  // October statements: what each insurer printed.
  const oct = expected.filter((x) => x.month === BROKER_STATEMENT_MONTH);
  const lineFrom = (x: ExpectedCommission, n: number,
    over: Partial<StatementLine> = {}): StatementLine => ({
    id: `stl-${pad(n, 4)}`, policyNo: x.policyNo, policyId: x.policyId,
    kind: x.kind, ...(x.endorsementId
      ? { endorsementId: x.endorsementId } : {}),
    basisFils: x.basisFils, rateBps: x.rateBps,
    commissionFils: x.expectedFils, ...over });
  const byInsurer = new Map<string, ExpectedCommission[]>();
  for (const x of oct) {
    byInsurer.set(x.insurerId, [...(byInsurer.get(x.insurerId) ?? []), x]);
  }
  const order = [...byInsurer.entries()].sort(
    (a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
  const statements: InsurerStatement[] = [];
  let n = 0;
  let claw = 0;
  order.forEach(([insId, xs], idx) => {
    const lines: StatementLine[] = [];
    const news = xs.filter((x) => x.kind === "new_business"
      || x.kind === "renewal");
    xs.forEach((x) => {
      // 0: a policy the insurer left off; 1: a wrong rate.
      if (idx === 0 && x === news[1]) return;
      if (idx === 1 && x === news[0]) {
        const rate = x.rateBps - 250n;
        lines.push(lineFrom(x, ++n, { rateBps: rate,
          commissionFils: bpsOf(x.basisFils, rate) }));
        return;
      }
      if (x.kind === "clawback" && claw++ % 2 === 0) {
        // The insurer took back the whole commission, not pro rata.
        const p = policies.find((y) => y.id === x.policyId)!;
        const full = bpsOf(p.premiumFils, x.rateBps);
        lines.push(lineFrom(x, ++n, { basisFils: fils(-p.premiumFils),
          commissionFils: fils(-full) }));
        return;
      }
      lines.push(lineFrom(x, ++n));
    });
    if (idx === 2) {
      // A policy number that is not in the broker's book.
      const base = news[0] ?? xs[0]!;
      lines.push({ id: `stl-${pad(++n, 4)}`, policyNo: "UNK-2026-99999M",
        kind: "new_business", basisFils: base.basisFils,
        rateBps: base.rateBps, commissionFils: base.expectedFils });
    }
    statements.push({ id: `stm-${insId.slice(4)}-2026-10`, insurerId: insId,
      month: BROKER_STATEMENT_MONTH,
      receivedOn: addDays(BROKER_TODAY, -rng.int(1, 6)), lines,
      totalFils: sum(lines.map((l) => l.commissionFils)) });
  });
  statements.sort((a, b) => (a.insurerId < b.insurerId ? -1 : 1));
  // October is matched or mismatch; earlier months were received.
  const printed = new Map(statements.flatMap((st) => st.lines.map((l) =>
    [`${l.policyNo}|${l.kind}|${l.endorsementId ?? ""}`, l] as const)));
  for (const x of oct) {
    const l = printed.get(`${x.policyNo}|${x.kind}|${x.endorsementId ?? ""}`);
    x.status = l && l.commissionFils === x.expectedFils ? "matched"
      : "mismatch";
  }
  return { expectedCommissions: expected, statements };
}
