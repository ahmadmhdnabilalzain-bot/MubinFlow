import { fils, type Fils } from "@payroll/engine";
import {
  count,
  money,
  text,
  type Explanation,
  type ExplainInput,
  type ExplainRule,
  type ExplainStep,
} from "../components/explain/types";
import { pctText } from "./fmt";
import {
  CHURN_MAX,
  EFFORT,
  HIGH_CHURN,
  HIGH_LEAD,
  LEAD_MAX,
  MEDIUM_CHURN,
  MEDIUM_LEAD,
  type BookView,
  type CashLine,
  type ChurnRow,
  type CrossRow,
  type Factor,
  type InsurerRow,
  type LeadRow,
  type RetentionLine,
  type Slice,
} from "./model";
import type { Say, WordKey } from "./words";

/**
 * The working behind each figure, in the reader's language. Money stays
 * a money value (the panel draws it, so Hide amounts masks it) and no
 * amount is written into a sentence. Every sum is exact: the steps add
 * up to the result. Each says what it leaves out and that it is a
 * sample.
 */
const rule = (say: Say, t: string): ExplainRule => ({ text: t,
  status: "convention", statusLabel: null, citation: say("bi.ex.cite") });

const sample = (say: Say): ExplainRule => rule(say, say("bi.ex.rule.sample"));

const base = (say: Say, id: string, title: string, subject: string,
  summary: string): Pick<Explanation, "id" | "title" | "subject" |
  "summary" | "scope"> => ({ id: `broker-insights:${id}`, title, subject,
  summary, scope: say("bi.ex.scope") });

const input = (label: string, value: ExplainInput["value"], from: string)
  : ExplainInput => ({ label, value, from });

// ------------------------------------------------------------- the book

export function inForceExplain(say: Say, book: BookView,
  lineName: (id: string) => string): Explanation {
  return { ...base(say, "inforce", say("bi.ex.inForce.title"),
    say("bi.tile.inForce"), say("bi.ex.inForce.summary")),
  result: { label: say("bi.ex.inForce.total"), value: money(book.nowFils) },
  inputs: book.byLine.map((l) => input(lineName(l.id),
    count(l.count, String(l.count)), say("bi.ex.from.policies"))),
  rules: [rule(say, say("bi.ex.inForce.rule"))],
  steps: [...book.byLine.map((l): ExplainStep => ({
    text: say("bi.ex.inForce.step", { line: lineName(l.id), n: l.count }),
    value: money(l.fils), op: "add" })),
  { text: say("bi.ex.inForce.total"), value: money(book.nowFils),
    op: "total" }],
  notComputed: [say("bi.ex.left.vat"), say("bi.ex.left.future")] };
}

export function growthExplain(say: Say, book: BookView): Explanation {
  const diff = fils(book.nowFils - book.yearAgoFils);
  return { ...base(say, "growth", say("bi.ex.growth.title"),
    say("bi.tile.growth"), say("bi.ex.growth.summary")),
  result: { label: say("bi.ex.growth.pct"), value: text(
    book.growthBps === null ? say("bi.dash")
      : pctText(book.growthBps, true)) },
  inputs: [input(say("bi.ex.growth.now"), money(book.nowFils),
    say("bi.ex.from.policies")),
  input(say("bi.ex.growth.ago"), money(book.yearAgoFils),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.growth.rule")), rule(say,
    say("bi.ex.growth.base")), rule(say, say("bi.ex.rule.bps"))],
  steps: [{ text: say("bi.ex.growth.now"), value: money(book.nowFils),
    op: "add" },
  { text: say("bi.ex.growth.less"), value: money(book.yearAgoFils),
    op: "less" },
  { text: say("bi.ex.growth.diff"), value: money(diff), op: "total" }],
  notComputed: [say("bi.book.thin"), say("bi.ex.left.future")] };
}

/** The headline when the year-ago base is too small to compare with. */
export function newBusinessExplain(say: Say, book: BookView): Explanation {
  return { ...base(say, "newbiz", say("bi.ex.new.title"),
    say("bi.tile.newBiz"), say("bi.ex.new.summary")),
  result: { label: say("bi.ex.new.total"), value: money(book.newFils) },
  inputs: [input(say("bi.col.policies"), count(book.newCount,
    String(book.newCount)), say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.new.rule")),
    rule(say, say("bi.ex.growth.base")), sample(say)],
  steps: [{ text: say("bi.ex.new.step", { n: book.newCount }),
    value: money(book.newFils), op: "add" },
  { text: say("bi.ex.new.total"), value: money(book.newFils),
    op: "total" }],
  notComputed: [say("bi.ex.new.why"), say("bi.ex.left.vat")] };
}

export function monthExplain(say: Say, month: string, label: string,
  written: number, writtenFils: Fils): Explanation {
  return { ...base(say, `month:${month}`, say("bi.ex.month.title",
    { month: label }), label, say("bi.ex.month.summary", { month: label })),
  result: { label: say("bi.ex.month.total"), value: money(writtenFils) },
  inputs: [input(say("bi.col.policies"), count(written, String(written)),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.month.rule"))],
  steps: [{ text: say("bi.ex.month.step", { n: written }),
    value: money(writtenFils), op: "add" },
  { text: say("bi.ex.month.total"), value: money(writtenFils),
    op: "total" }],
  notComputed: [say("bi.ex.left.vat")] };
}

export function shareExplain(say: Say, name: string, s: Slice,
  whole: Fils): Explanation {
  return { ...base(say, `share:${s.id}`, say("bi.ex.share.title", { name }),
    name, say("bi.ex.share.summary")),
  result: { label: say("bi.col.share"), value: text(pctText(s.shareBps)) },
  inputs: [input(say("bi.ex.share.slice"), money(s.fils),
    say("bi.ex.from.policies")),
  input(say("bi.ex.share.whole"), money(whole),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.rule.bps"))],
  steps: [{ text: say("bi.ex.share.slice"), value: money(s.fils) },
    { text: say("bi.ex.share.whole"), value: money(whole) }],
  notComputed: [say("bi.ex.left.vat")] };
}

// ------------------------------------------------------------- insurers

export function perEffortExplain(say: Say, name: string, r: InsurerRow,
  total: number): Explanation {
  return { ...base(say, `insurer:${r.insurerId}`, say("bi.ex.per.title",
    { name }), name, say("bi.ex.per.summary")),
  result: { label: say("bi.ins.col.per"), value: money(r.perEffortFils) },
  inputs: [input(say("bi.ex.per.commission"), money(r.commissionFils),
    say("bi.ex.from.statements")),
  input(say("bi.ex.per.units"), count(r.effort, String(r.effort)),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.per.rule", { policy: EFFORT.policy,
    endorsement: EFFORT.endorsement, claim: EFFORT.claim })),
  rule(say, say("bi.ex.rule.bps"))],
  steps: [{ text: say("bi.ex.per.policies", { n: r.policies }),
    value: count(r.policies * EFFORT.policy, String(
      r.policies * EFFORT.policy)) },
  { text: say("bi.ex.per.endorsements", { n: r.endorsements }),
    value: count(r.endorsements * EFFORT.endorsement, String(
      r.endorsements * EFFORT.endorsement)) },
  { text: say("bi.ex.per.claims", { n: r.claimsCount }),
    value: count(r.claimsCount * EFFORT.claim, String(
      r.claimsCount * EFFORT.claim)) },
  { text: say("bi.ex.per.units"), value: count(r.effort,
    String(r.effort)) },
  { text: say("bi.ex.per.commission"), value: money(r.commissionFils) },
  { text: say("bi.ex.per.ranked", { n: r.rank, total }) }],
  notComputed: [say("bi.ex.left.offbook"), say("bi.ex.left.future")] };
}

export function ratioExplain(say: Say, name: string, r: InsurerRow)
  : Explanation {
  return { ...base(say, `ratio:${r.insurerId}`, say("bi.ex.ratio.title",
    { name }), name, say("bi.ex.ratio.summary")),
  result: { label: say("bi.ins.col.ratio"), value: text(
    pctText(r.claimsRatioBps)) },
  inputs: [input(say("bi.ex.ratio.paid"), money(r.settledFils),
    say("bi.ex.from.claims")),
  input(say("bi.ex.ratio.placed"), money(r.placedFils),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.rule.bps"))],
  steps: [{ text: say("bi.ex.ratio.paid"), value: money(r.settledFils) },
    { text: say("bi.ex.ratio.placed"), value: money(r.placedFils) }],
  notComputed: [say("bi.ex.left.offbook")] };
}

// ------------------------------------------------------------ retention

export function retentionExplain(say: Say, r: RetentionLine,
  lineName: string): Explanation {
  const total = r.renewed + r.lapsed;
  return { ...base(say, `retention:${r.line}`, say("bi.ex.ret.title",
    { line: lineName }), lineName, say("bi.ex.ret.summary")),
  result: { label: say("bi.ret.col.rate"), value: text(total === 0
    ? say("bi.dash") : pctText(r.rateBps)) },
  inputs: [input(say("bi.ex.ret.renewed"), count(r.renewed,
    String(r.renewed)), say("bi.ex.from.policies")),
  input(say("bi.ex.ret.lapsed"), count(r.lapsed, String(r.lapsed)),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.ret.rule")), rule(say,
    say("bi.ex.rule.bps"))],
  steps: [{ text: say("bi.ex.ret.renewed"), value: count(r.renewed,
    String(r.renewed)), op: "add" },
  { text: say("bi.ex.ret.lapsed"), value: count(r.lapsed,
    String(r.lapsed)), op: "add" },
  { text: say("bi.ex.ret.total"), value: count(total, String(total)),
    op: "total" }],
  notComputed: total === 0 ? [say("bi.ex.ret.none")]
    : [say("bi.ex.left.future")] };
}

// ------------------------------------------------------------ cash flow

export type CashKind = "billed" | "collected" | "outstanding" | "pastDue" |
  "commission" | "statement";

const CASH_KEY: Record<CashKind, keyof Omit<CashLine, "line">> = {
  billed: "billedFils", collected: "collectedFils",
  outstanding: "outstandingFils", pastDue: "pastDueFils",
  commission: "commissionFils", statement: "statementFils" };

export function cashExplain(say: Say, kind: CashKind,
  row: Omit<CashLine, "line"> & { line: string }, lineName: string)
  : Explanation {
  const value = row[CASH_KEY[kind]];
  const what = say(`bi.ex.cash.${kind}` as WordKey);
  const steps: ExplainStep[] = kind === "outstanding"
    ? [{ text: say("bi.ex.cash.step.billed"), value: money(row.billedFils),
      op: "add" },
    { text: say("bi.ex.cash.step.less"), value: money(row.collectedFils),
      op: "less" },
    { text: say("bi.ex.cash.step.out"), value: money(value),
      op: "total" }]
    : [{ text: what, value: money(value) }];
  const from = kind === "commission" || kind === "statement"
    ? say("bi.ex.from.statements") : kind === "collected"
      ? say("bi.ex.from.payments") : say("bi.ex.from.invoices");
  return { ...base(say, `cash:${kind}:${row.line}`,
    say("bi.ex.cash.title", { what, line: lineName }), lineName,
    say(`bi.ex.cash.summary.${kind}` as WordKey)),
  result: { label: what, value: money(value) },
  inputs: [input(what, money(value), from)],
  rules: [rule(say, say("bi.ex.cash.rule.credit")),
    rule(say, say("bi.ex.cash.rule.past"))],
  steps, notComputed: [say("bi.cash.demo"), say("bi.ex.left.offbook")] };
}

// --------------------------------------------------------------- scores

const POINTS_MAX = LEAD_MAX;

function leadFactorText(say: Say, f: Factor, sourceName: (s: string) =>
  string, budgetName: (s: string) => string, lineName: string): string {
  const fact = f.fact;
  switch (f.id) {
    case "source": return say("bi.f.source",
      { fact: sourceName(String(fact)) });
    case "response": return say("bi.f.response", { fact });
    case "line": return say("bi.f.line", { fact: lineName });
    case "size": return say("bi.f.size", { fact });
    case "existing": return say("bi.f.existing", { fact });
    case "expiry": return Number(fact) < 0 ? say("bi.f.expiry.none")
      : say("bi.f.expiry.known", { fact });
    case "documents": return say("bi.f.documents", { fact });
    default: return say("bi.f.budget", { fact: budgetName(String(fact)) });
  }
}

export function leadExplain(say: Say, r: LeadRow, names: {
  source(s: string): string; budget(s: string): string; line: string;
}): Explanation {
  const steps: ExplainStep[] = r.factors.map((f) => ({
    text: leadFactorText(say, f, names.source, names.budget, names.line),
    value: count(f.points, `${f.points} / ${f.max}`), op: "add" as const }));
  return { ...base(say, `lead:${r.opportunityId}`, say("bi.ex.lead.title",
    { name: r.prospect }), r.prospect, say("bi.ex.lead.summary",
    { max: POINTS_MAX })),
  result: { label: say("bi.ex.lead.total"), value: count(r.score,
    `${r.score} / ${POINTS_MAX}`) },
  inputs: [input(say("bi.lead.col.expected"), money(r.expectedPremiumFils),
    say("bi.ex.from.leads"))],
  rules: [sample(say), rule(say, say("bi.ex.lead.band", {
    high: HIGH_LEAD, medium: MEDIUM_LEAD }))],
  steps: [...steps, { text: say("bi.ex.lead.total"), value: count(r.score,
    `${r.score} / ${POINTS_MAX}`), op: "total" }],
  notComputed: [say("bi.ex.left.future"), say("bi.ex.left.offbook")] };
}

function churnFactorText(say: Say, f: Factor): string {
  const fact = f.fact;
  switch (f.id) {
    case "pastdue": return say(Number(fact) === 1 ? "bi.f.pastdue"
      : "bi.f.pastdue.none");
    case "claims": return say("bi.f.claims", { fact });
    case "price": return say("bi.f.price", { fact });
    default: return Number(fact) >= 999 ? say("bi.f.contact.never")
      : say("bi.f.contact", { fact });
  }
}

export function churnExplain(say: Say, r: ChurnRow, name: string)
  : Explanation {
  const steps: ExplainStep[] = r.factors.map((f) => ({
    text: churnFactorText(say, f),
    value: count(f.points, `${f.points} / ${f.max}`), op: "add" as const }));
  return { ...base(say, `churn:${r.policyId}`, say("bi.ex.churn.title",
    { name }), name, say("bi.ex.churn.summary", { max: CHURN_MAX })),
  result: { label: say("bi.ex.churn.total"), value: count(r.score,
    `${r.score} / ${CHURN_MAX}`) },
  inputs: [input(say("bi.col.premium"), money(r.premiumFils),
    say("bi.ex.from.policies")),
  input(say("bi.churn.col.ends"), text(r.end),
    say("bi.ex.from.policies"))],
  rules: [sample(say), rule(say, say("bi.ex.churn.band", {
    high: HIGH_CHURN, medium: MEDIUM_CHURN }))],
  steps: [...steps, { text: say("bi.ex.churn.total"), value: count(r.score,
    `${r.score} / ${CHURN_MAX}`), op: "total" }],
  notComputed: [say("bi.ex.left.future"), say("bi.ex.left.offbook")] };
}

// ----------------------------------------------------------- cross-sell

export function crossExplain(say: Say, r: CrossRow, name: string)
  : Explanation {
  const toMedical = r.direction === "motor_to_medical";
  const has = say(toMedical ? "bi.ex.cross.motor" : "bi.ex.cross.medical");
  const lacks = say(toMedical ? "bi.ex.cross.medical" : "bi.ex.cross.motor");
  const steps: ExplainStep[] = [{ text: say("bi.ex.cross.has",
    { what: has }), value: count(r.policyIds.length,
    String(r.policyIds.length)) },
  { text: say("bi.ex.cross.lacks", { what: lacks }) },
  { text: say("bi.ex.cross.existing"), value: money(r.existingFils) }];
  if (r.bareVehicles > 0) {
    steps.push({ text: say("bi.ex.cross.bare"), value: count(
      r.bareVehicles, String(r.bareVehicles)) });
  }
  if (r.dependants > 0) {
    steps.push({ text: say("bi.ex.cross.kids"), value: count(
      r.dependants, String(r.dependants)) });
  }
  return { ...base(say, `cross:${r.direction}:${r.clientId}`,
    say("bi.ex.cross.title", { name }), name, say("bi.ex.cross.summary")),
  result: { label: say("bi.cross.col.direction"), value: text(
    say(toMedical ? "bi.cross.motor_to_medical"
      : "bi.cross.medical_to_motor")) },
  inputs: [input(say("bi.ex.cross.existing"), money(r.existingFils),
    say("bi.ex.from.policies"))],
  rules: [rule(say, say("bi.ex.cross.rule"))],
  steps, notComputed: [say("bi.ex.left.future"),
    say("bi.ex.left.offbook")] };
}
