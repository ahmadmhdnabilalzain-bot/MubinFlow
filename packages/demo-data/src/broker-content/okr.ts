import { registerContent } from "../content-registry";
import type { DeptRow, InitiativeRow, Ob, OkrContent } from "../okr";
import { theEmployer } from "../workforce";

/**
 * The broker's objectives and key results (DB2): a UAE broker of motor
 * and medical cover that places risk with insurers and earns commission.
 * Every objective, key result, goal link and person keeps the id the
 * shipped bank table uses (ob-co-service, kr-co-digital-3, emp-016...),
 * because the department objectives, check-ins, initiatives and tests
 * point at them; the words, units and figures are the broker's.
 * Departments by key: retail is Motor sales, corp is Medical accounts,
 * ops is Operations, credit is Claims. Counts stay under 1,000, as the
 * seed tests expect of every non-money figure. The regulator is the
 * neutral "the regulator": no rule or authority is named. Tenant words
 * are read inside the functions (tests/words-lazy.test.ts). FICTIONAL.
 */
const FY = "fy-2026";
const Q3 = "q3-2026";
const Q4 = "q4-2026";

const company = (): Ob[] => [
  { id: "ob-co-service", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "service", with: ["emp-003", "emp-004"],
    title: "Serve every client faster and better",
    why: `Clients judge ${theEmployer()} by how quickly a question is ` +
      `answered.`,
    krs: [
      { id: "kr-co-service-1", goal: "goal-retail-1", weight: 40,
        title: "Client queries solved the same day" },
      { id: "kr-co-service-2", title: "Net promoter score", unit: "score",
        start: 41, target: 55, current: 52, weight: 35 },
      { id: "kr-co-service-3", title: "Average wait for a client on the " +
        "phone", unit: "minutes", down: true, start: 12, target: 6,
      current: 7, weight: 25 },
      { id: "kr-co-service-4", title: "New policies placed this year",
        unit: "count", start: 0, target: 900, current: 780,
        weight: 20 }] },
  { id: "ob-co-emirati", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "emiratisation", with: ["emp-028"],
    title: "Build a skilled team with more Emiratis in it",
    why: "Management set its own target for Emirati colleagues and " +
      "their development.",
    krs: [
      { id: "kr-co-emirati-1", staff: true, start: 40, target: 50,
        weight: 40, title: "Emirati share of staff", unit: "percent" },
      { id: "kr-co-emirati-2", unit: "count", start: 0, target: 8,
        current: 7, weight: 30, last: "2026-10-16",
        title: "Emirati graduates in the development programme" },
      { id: "kr-co-emirati-3", goal: "goal-exec-3", weight: 30,
        title: "Staff engagement score" }] },
  { id: "ob-co-digital", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "digital", with: ["emp-030", "emp-003"],
    title: "Move more clients to online renewals",
    why: "Online renewals are faster for clients and cheaper to run.",
    krs: [
      { id: "kr-co-digital-1", unit: "percent", start: 31, target: 50,
        current: 46, weight: 35, title: "Clients active on the client app" },
      { id: "kr-co-digital-2", unit: "percent", start: 20, target: 40,
        current: 33, weight: 35, last: "2026-10-21",
        title: "Renewals completed online" },
      { id: "kr-co-digital-3", goal: "goal-retail-2", weight: 30,
        title: "New motor policies placed" }] },
  { id: "ob-co-risk", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "risk", with: ["emp-021", "emp-024"],
    title: "Keep conduct and records strong",
    why: "A broker earns trust by finding problems before the regulator " +
      "or a client does.",
    krs: [
      { id: "kr-co-risk-1", goal: "goal-compliance-1", weight: 30,
        title: "Client check alerts closed within 3 days" },
      { id: "kr-co-risk-2", goal: "goal-compliance-3", weight: 25,
        title: "Returns to the regulator filed on time" },
      { id: "kr-co-risk-3", goal: "goal-credit-1", weight: 25,
        title: "Claims filed with the insurer within 2 days" },
      { id: "kr-co-risk-4", unit: "count", down: true, start: 14,
        target: 0, current: 3, weight: 20, last: "2026-10-22",
        title: "Audit findings open for more than 90 days" }] },
  { id: "ob-co-efficient", cycle: FY, level: "company", owner: "emp-001",
    dept: "dept-exec", theme: "efficiency", with: ["emp-026", "emp-016"],
    title: "Run a sound and efficient brokerage",
    why: "Steady books and on-time remittances keep clients, insurers " +
      "and the regulator at ease.",
    krs: [
      { id: "kr-co-efficient-1", goal: "goal-fin-1", weight: 30,
        title: "Month-end closes within 5 working days" },
      { id: "kr-co-efficient-2", goal: "goal-ops-1", weight: 30,
        title: "Premiums remitted to insurers before the cut-off" },
      { id: "kr-co-efficient-3", unit: "percent", start: 70, target: 100,
        current: 94, weight: 25, last: "2026-10-20",
        title: "Commission income as a share of plan" },
      { id: "kr-co-efficient-4", unit: "money", start: 0,
        target: 1200000, current: 960000, weight: 15, last: "2026-10-20",
        title: "Saved by moving manual work to the system" }] },
];

const depts = (): DeptRow[] => [
  ["exec", "dept-exec", "risk", "Report clearly to the owners and the " +
    "regulator", "Complete, on-time reports are the base of trust.",
  ["goal-exec-1", "goal-exec-2"]],
  ["retail", "dept-retail", "service", "Serve motor clients the same " +
    "day", "A same-day answer is what clients remember.",
  ["goal-retail-1", "goal-retail-3"]],
  ["corp", "dept-corp", "service", "Onboard company medical clients " +
    "well and on time", "New clients stay when the first month goes " +
    "smoothly.", ["goal-corp-1", "goal-corp-2", "goal-corp-3"]],
  ["ops", "dept-ops", "efficient", "Collect premiums and remit to " +
    "insurers on time", `Late or wrong remittances cost clients and ` +
    `${theEmployer()}.`, ["goal-ops-1", "goal-ops-2", "goal-ops-3"]],
  ["credit", "dept-credit", "risk", "Follow every claim up quickly and " +
    "carefully", "Speed and care in claim follow-up protect the " +
    "client's cover.", ["goal-credit-1", "goal-credit-2"]],
  ["compliance", "dept-compliance", "risk", "Stay ahead of conduct and " +
    "financial crime risk", "Alerts, training and returns are checked " +
    "every month.",
  ["goal-compliance-1", "goal-compliance-2", "goal-compliance-3"]],
  ["fin", "dept-fin", "efficient", "Close the books on time",
    "Trusted numbers each month let managers decide early.",
  ["goal-fin-1", "goal-fin-2", "goal-fin-3"]],
  ["hr", "dept-hr", "emirati", "Look after and develop our people",
    "Pay, joining and appraisals done on time keep people with us.",
  ["goal-hr-1", "goal-hr-2", "goal-hr-3"]],
  ["it", "dept-it", "digital", "Keep client channels secure and running",
    "Clients on the app need it to work, every day.",
  ["goal-it-1", "goal-it-2", "goal-it-3"]],
];

const yearlyPersonal = (): Ob[] => [
  { id: "ob-p-017-fy", cycle: FY, level: "personal", owner: "emp-017",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    title: "Meet my yearly collection and reconciliation targets",
    why: "My own goals from the appraisal plan, kept up to date for me.",
    krs: [
      { id: "kr-p-017-fy-1", goal: "goal-emp-017-1", weight: 60,
        title: "Reconciliation breaks cleared in 2 days" },
      { id: "kr-p-017-fy-2", goal: "goal-emp-017-2", weight: 40,
        title: "Policy file requests answered in a day" }] },
  { id: "ob-p-016-fy", cycle: FY, level: "personal", owner: "emp-016",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    title: "Lead operations to its yearly targets",
    why: "The operations manager's own goals for the year.",
    krs: [
      { id: "kr-p-016-fy-1", goal: "goal-emp-016-1", weight: 60,
        title: "Premiums remitted to insurers before the cut-off" },
      { id: "kr-p-016-fy-2", goal: "goal-emp-016-2", weight: 40,
        title: "Reconciliation breaks cleared in 2 days" }] },
];

const quarter = (): Ob[] => [
  { id: "ob-q4-ops", cycle: Q4, level: "department", owner: "emp-016",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    with: ["emp-017", "emp-018"], weight: 1,
    title: "Clear the October insurer statement breaks",
    why: "Old breaks hide real errors and slow the month-end.",
    krs: [
      { id: "kr-q4-ops-1", unit: "count", down: true, start: 14,
        target: 0, current: 9, weight: 60, last: "2026-10-23",
        title: "Open reconciliation breaks" },
      { id: "kr-q4-ops-2", unit: "count", down: true, start: 22,
        target: 0, current: 20, weight: 40, last: "2026-10-06", n: 2,
        title: "Unmatched statement lines older than 5 days" }] },
  { id: "ob-q4-retail", cycle: Q4, level: "department", owner: "emp-003",
    dept: "dept-retail", parent: "ob-dept-retail", theme: "service",
    with: ["emp-004", "emp-005"], weight: 1,
    title: "Get the offices ready for the renewal rush",
    why: "December is the busiest month for motor renewals.",
    krs: [
      { id: "kr-q4-retail-1", unit: "percent", start: 0, target: 100,
        current: 40, weight: 50,
        title: "Staff trained on the new renewals screen" },
      { id: "kr-q4-retail-2", unit: "count", down: true, start: 6,
        target: 0, current: 4, weight: 50, last: "2026-10-24",
        title: "Policy issuing errors in the quarter" }] },
  { id: "ob-q4-corp", cycle: Q4, level: "department", owner: "emp-011",
    dept: "dept-corp", parent: "ob-dept-corp", theme: "digital",
    with: ["emp-013"], weight: 1,
    title: "Onboard the fourth-quarter pipeline clients",
    why: "Signed clients this quarter set up next year's income.",
    krs: [
      { id: "kr-q4-corp-1", unit: "count", start: 0, target: 6,
        current: 1, weight: 60, last: "2026-10-22",
        title: "Pipeline clients fully onboarded" },
      { id: "kr-q4-corp-2", unit: "percent", start: 0, target: 100,
        current: 35, weight: 40, last: "2026-10-22",
        title: "Onboarding steps done in the client portal" }] },
  { id: "ob-q4-017", cycle: Q4, level: "personal", owner: "emp-017",
    dept: "dept-ops", parent: "ob-q4-ops", theme: "efficiency", weight: 1,
    title: "Cut remittance errors before the year end",
    why: "Fewer returned remittances means less work for everyone.",
    krs: [
      { id: "kr-q4-017-1", unit: "count", down: true, start: 8, target: 0,
        current: 6, weight: 50, last: "2026-10-19", n: 3,
        title: "Remittances returned because of my errors" },
      { id: "kr-q4-017-2", unit: "percent", start: 60, target: 100,
        current: 70, weight: 50, last: "2026-10-19", n: 3,
        title: "Remittances checked twice before release" }] },
  { id: "ob-q4-016", cycle: Q4, level: "personal", owner: "emp-016",
    dept: "dept-ops", parent: "ob-q4-ops", theme: "efficiency", weight: 1,
    title: "Give the team one clear way to match statement lines",
    why: "One written matching rule saves each person an hour a week.",
    krs: [
      { id: "kr-q4-016-1", unit: "count", start: 0, target: 6,
        current: 2, weight: 100, last: "2026-10-23",
        title: "Matching rules written and agreed" }] },
  { id: "ob-q4-028", cycle: Q4, level: "personal", owner: "emp-028",
    dept: "dept-hr", parent: "ob-dept-hr", theme: "people", weight: 1,
    title: "Finish the year's appraisal round",
    why: "People should hear their result before the year closes.",
    krs: [
      { id: "kr-q4-028-1", unit: "percent", start: 0, target: 100,
        current: 85, weight: 100, last: "2026-10-23",
        title: "Self-assessments received" }] },
  { id: "ob-q4-030", cycle: Q4, level: "personal", owner: "emp-030",
    dept: "dept-it", parent: "ob-dept-it", theme: "digital", weight: 1,
    title: "Patch the broking system before the year-end freeze",
    why: "A frozen system cannot be patched in December.",
    krs: [
      { id: "kr-q4-030-1", unit: "percent", start: 0, target: 100,
        current: 55, weight: 100, last: "2026-10-24",
        title: "Critical patches applied" }] },
  { id: "ob-q4-031", cycle: Q4, level: "personal", owner: "emp-031",
    dept: "dept-it", parent: "ob-q4-030", theme: "digital", weight: 1,
    title: "Move the app logs to the new monitoring screen",
    why: "Faster alerts mean fewer clients notice an outage.",
    krs: [
      { id: "kr-q4-031-1", unit: "percent", start: 0, target: 100,
        current: 30, weight: 100, last: "2026-10-22",
        title: "Services sending logs to the new screen" }] },
  { id: "ob-q4-021", cycle: Q4, level: "personal", owner: "emp-021",
    dept: "dept-credit", parent: "ob-dept-credit", theme: "risk",
    weight: 1, title: "Clear the old claims backlog",
    why: "Claims followed up late are the ones that surprise clients.",
    krs: [
      { id: "kr-q4-021-1", unit: "count", down: true, start: 12,
        target: 0, current: 7, weight: 100, last: "2026-10-23",
        title: "Open claims waiting for an insurer reply" }] },
];

const closed = (): Ob[] => [
  { id: "ob-q3-ops", cycle: Q3, level: "department", owner: "emp-016",
    dept: "dept-ops", parent: "ob-dept-ops", theme: "efficiency",
    weight: 1, with: ["emp-017"],
    title: "Move premium checks to the new screen",
    why: "One screen replaces three spreadsheets.",
    krs: [
      { id: "kr-q3-ops-1", unit: "percent", start: 0, target: 100,
        current: 100, weight: 50, last: "2026-09-29", n: 8,
        title: "Premium receipts checked on the new screen" },
      { id: "kr-q3-ops-2", unit: "count", start: 0, target: 12,
        current: 8, weight: 50, last: "2026-09-29", n: 8,
        title: "Manual premium checks removed" }] },
  { id: "ob-q3-retail", cycle: Q3, level: "department", owner: "emp-003",
    dept: "dept-retail", parent: "ob-dept-retail", theme: "service",
    weight: 1, title: "Place more motor renewals at the office",
    why: "A renewal is the first step to a longer relationship.",
    krs: [
      { id: "kr-q3-retail-1", unit: "count", start: 0, target: 150,
        current: 118, weight: 100, last: "2026-09-30", n: 8,
        title: "Motor renewals placed in the quarter" }] },
  { id: "ob-q3-017", cycle: Q3, level: "personal", owner: "emp-017",
    dept: "dept-ops", parent: "ob-q3-ops", theme: "people", weight: 1,
    title: "Learn the reconciliation tool",
    why: "I should be able to do a month's reconciliation without help.",
    krs: [
      { id: "kr-q3-017-1", unit: "count", start: 0, target: 20,
        current: 20, weight: 60, last: "2026-09-28", n: 6,
        title: "Reconciliations done without help" },
      { id: "kr-q3-017-2", unit: "count", start: 0, target: 4,
        current: 3, weight: 40, last: "2026-09-28", n: 6,
        title: "Training modules finished" }] },
];

const initiatives = (): InitiativeRow[] => [
  ["kr-q4-ops-2", "Ask each insurer for the three oldest unmatched " +
    "statement lines", "emp-017", "2026-10-30", "", false],
  ["kr-q4-ops-2", "Agree matching rules for insurer commission " +
    "statements", "emp-018", "2026-11-06", "", false],
  ["kr-q4-ops-1", "Clear the September breaks first", "emp-017",
    "2026-10-20", "", true],
  ["kr-co-digital-2", "Move renewal reminders to the client app",
    "emp-004", "2026-11-15", "", false],
  ["kr-co-emirati-1", "Open the next graduate cohort", "emp-028",
    "2026-11-12", "", false],
  ["kr-q4-corp-1", "Book kick-off calls with the three signed clients",
    "emp-013", "2026-10-29", "", false],
  ["kr-q4-030-1", "Patch the broking system test environment",
    "emp-031", "2026-11-03", "", false],
  ["kr-q4-retail-1", "Run two renewals screen sessions per office",
    "emp-005", "2026-11-10", "", false],
];

const review = (): { summary: string; decisions: string[] } => ({
  summary: "Premium checks moved to the new screen on time. " +
    "Motor renewals reached 118 of 150 and manual checks 8 of 12. " +
    "Three key results carry into the fourth quarter.",
  decisions: ["Carry the unfinished premium checks into Q4.",
    "Keep the renewals target for the next quarter."] });

const BROKER_OKR: OkrContent = { company, depts, yearlyPersonal, quarter,
  closed, initiatives, review };

registerContent("broker", "okr", BROKER_OKR);
