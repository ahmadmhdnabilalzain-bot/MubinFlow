/**
 * Broker words for positions (DB1): the labels of every job,
 * department and office key the shipped labels do not already cover,
 * the role profiles (grades.ts), the daily tasks and the projects
 * (work-today.ts). Keys never change; only the prose on them does.
 * FICTIONAL. A broker places motor and medical cover with insurers and
 * earns commission; it does not carry the risk.
 */
import { registerContent } from "../content-registry";
import { deptLabel, jobLabel, placeShort, salaryFile, term, theEmployer }
  from "../workforce";

/** `[purpose, responsibilities]` by job key (grades.ts ROLES shape). */
export type RoleTable = Record<string, [string, string[]]>;
/** `[title, link]`: a goal number (1 to 3), a project id or null. */
export type TaskTable = Record<string, [string, number | string | null][]>;

/** Labels not in workforce-broker.ts: the rest of the 12 departments'
 * and jobs' words, so no bank title is left in view. */
export const BROKER_EXTRA_LABELS: Readonly<Record<string, string>> = {
  "dept.compliance": "Compliance and client checks",
  "dept.fin": "Finance and commissions",
  "job.finance-manager": "Finance and commissions manager",
  "job.accountant": "Commission accountant",
  "job.compliance-officer": "Compliance and conduct officer",
};

const roleProfiles = (): RoleTable => ({
  "general-manager": [`Runs ${theEmployer()} day to day: the producers, ` +
    "the account handlers and the claims team, and the relationships with " +
    "the insurers on the panel.", ["Sets the yearly plan and the " +
    "commission targets", "Chairs the management meeting",
    "Signs off pay runs and senior hires"]],
  "executive-assistant": ["Keeps the principal broker's office running " +
    "and the meeting papers on time.", ["Manages the diary and visitors",
    "Prepares and files meeting papers",
    "Follows up actions agreed with the insurers"]],
  "branch-manager": ["Leads one sales team: its producers, its quotes " +
    "and its renewals.", ["Leads the team and its rota",
    "Reviews open quotes and renewals each morning",
    "Answers for service quality and complaints"]],
  "customer-service-officer": ["Helps clients with their policies, " +
    "documents and questions.", ["Updates client details and documents",
    "Solves queries the same day where possible",
    `Passes complaints to the ${jobLabel("branch-manager")
      .toLowerCase()}`]],
  teller: ["Sells motor cover: finds the client's needs, compares " +
    "insurers' quotes and places the policy.", ["Prepares motor quotes " +
    "from the insurer panel", "Follows up each quote until it is placed " +
    "or declined", "Reminds clients before their renewal date"]],
  "head-of-corporate": [
    `Leads ${deptLabel("corp").toLowerCase()}: the company ` +
    "clients, their staff cover and the team.",
    ["Sets the plan for group medical " +
    "clients", "Leads the account handlers",
    "Takes large renewals to the insurers' underwriters"]],
  "relationship-manager": ["Looks after a book of company clients' " +
    "medical cover and grows it.", ["Holds a review before each renewal",
    "Prepares the census and quote request with the client",
    "Brings in new company clients"]],
  "relationship-officer": ["Supports the senior account handlers with " +
    "client files and requests.", ["Keeps member lists complete",
    "Handles additions and deletions of members",
    "Prepares review packs before client meetings"]],
  "operations-manager": ["Runs policy servicing, premium collection and " +
    "the records for the whole firm.", ["Leads the operations team",
    "Makes sure premiums reach the insurers on time",
    "Clears unmatched payments and statement differences"]],
  "payments-officer": ["Collects premiums from clients and passes them " +
    "to the insurers correctly and on time.", ["Sends payment links and " +
    "chases overdue premiums", "Matches receipts to policies",
    "Keeps the premium log up to date"]],
  "operations-officer": ["Keeps policy servicing and the back-office " +
    "work moving.", ["Processes endorsements and cancellations",
    "Checks policy documents against the insurer's schedule",
    "Prepares the daily operations report"]],
  "archive-clerk": [`Files and finds ${theEmployer()}'s policy records.`,
    ["Files signed proposals the same day",
      "Answers records requests within a day",
      "Keeps the document register in order"]],
  "credit-risk-manager": ["Leads the claims team: motor and medical " +
    "claims followed through with the insurers.", ["Leads the claims " +
    "officers", "Reviews open claims and slow insurers each week",
    "Reports claims trends to the principal broker"]],
  "credit-analyst": ["Helps clients through a claim: the forms, the " +
    "documents and the follow-up with the insurer or health " +
    "administrator.", ["Registers each claim with the insurer the same day",
    "Chases missing documents and replies",
    "Keeps the client told of each step"]],
  "compliance-officer": [`Looks after ${theEmployer()}'s records of ` +
    "consent, complaints and client checks.", ["Leads the client checks " +
    "analyst", "Keeps consent and complaint records current",
    "Trains staff on handling client data"]],
  "aml-analyst": ["Carries out client checks and reviews unusual " +
    "activity.", ["Completes checks on new clients",
    "Escalates unusual cases",
    "Keeps case notes complete"]],
  "finance-manager": ["Leads finance: premium accounts, commission " +
    "received and the month-end.", ["Closes the month within five working " +
    "days", "Reconciles insurer commission statements",
    "Explains budget variances"]],
  accountant: ["Keeps the books: premiums, commission and suppliers.",
    ["Posts journals and accruals",
      "Matches insurer commission to expected commission",
      "Prepares the month-end schedules"]],
  "hr-manager": ["Leads HR: people, pay and the policies behind them.",
    ["Signs off pay runs before the cut-off",
      "Leads hiring, joining and leaving",
      "Keeps the company guidelines current"]],
  "hr-officer": ["Runs the day-to-day HR work for every team.",
    ["Prepares the pay run inputs",
      "Completes joiner checklists within 30 days",
      "Answers staff questions on the HR help desk"]],
  "it-manager": ["Leads IT: the systems, access and security.",
    ["Keeps the broking system available",
      "Signs off access requests",
      "Makes sure security patches go on in time"]],
  "systems-engineer": [`Builds and keeps ${theEmployer()}'s systems ` +
    "running.", ["Applies patches and upgrades",
    "Closes access requests within two days",
    "Monitors the broking system"]],
});

const dailyTasks: TaskTable = {
  "general-manager": [["Sign off the October pay run", 1],
    ["Review the sales team's quote pack", 1],
    ["Sign off the broking system go-live plan", "prj-core-upgrade"],
    ["Meet the insurers on the panel about slow claims", 2],
    ["Chair the staff engagement review", 3]],
  "executive-assistant": [["Prepare the management meeting pack", 1],
    ["Book the insurer review meeting room", 2],
    ["Send the management meeting minutes", 1],
    ["Update the principal broker's travel plan", null],
    ["Collect the engagement survey slides", 3]],
  "branch-manager": [["Review today's open motor quotes", 1],
    ["Check the renewals due in 15 days", 3],
    ["Hold the morning team huddle", 1],
    ["Sign off the weekly roster", null],
    ["Follow up open client complaints", 1]],
  "customer-service-officer": [["Call back clients from yesterday", 1],
    ["Close open policy queries", 1],
    ["Send the policy documents on the list", 2],
    ["Update the waiting-area notices", null],
    ["File the signed proposal forms", 3]],
  teller: [["Send the motor quotes requested yesterday", 1],
    ["Follow up quotes shared three days ago", 3],
    ["Call clients whose policy ends in 15 days", 3],
    ["Update the vehicle details on two files", null],
    ["Finish the motor cover refresher", null]],
  "head-of-corporate": [["Review the new company quote requests", 1],
    ["Sign off the onboarding review", "prj-onboarding"],
    ["Meet the two largest company clients", 2],
    ["Check renewal quotes sent to clients", 3],
    ["Set next quarter's targets", 1]],
  "relationship-manager": [["Hold a renewal review with a company client",
    2], ["Send the census to the insurers for quotes", 3],
    ["Update company contact records", "prj-onboarding"],
    ["Prepare the pipeline call notes", 1],
    ["Chase missing staff Emirates ID copies", "prj-onboarding"]],
  "relationship-officer": [["Collect member documents for the new " +
    "policy", "prj-onboarding"], ["Book client review meetings", 2],
    ["Update the onboarding tracker", 1],
    ["Draft the client welcome letters", 1],
    ["Check signed member declarations", 3]],
  get "operations-manager"(): [string, number | string | null][] {
    return [[`Sign off the ${salaryFile()} release`, "prj-month-end"],
      ["Review unmatched premium receipts", 2],
      ["Sign off cancellations and refunds", 1],
      ["Plan the month-end late shift", "prj-month-end"],
      ["Check the records request backlog", 3]];
  },
  get "payments-officer"(): [string, number | string | null][] {
    return [["Match yesterday's premium receipts", 2],
      ["Send payment links for premiums due this week", 1],
      ["Chase the overdue premium list", 1],
      ["Match refunds to cancelled policies", 2],
      [`Prepare the ${salaryFile()} checks`, "prj-month-end"]];
  },
  "operations-officer": [["Process the endorsement requests", 1],
    ["Check the insurer statement against our records", 2],
    ["Update the servicing checklist", null],
    ["Scan the signed proposals", 3],
    ["Close the old unmatched items", 2]],
  "archive-clerk": [["Answer the records file requests", 3],
    ["Box the September files", 3],
    ["Log new files to the register", 3],
    ["Return files to the storeroom", null],
    ["Check the retention list", null]],
  "credit-risk-manager": [["Review the claims waiting on insurers", 2],
    ["Review two open medical claims", 1],
    ["Sign off the claims status report", 3],
    ["Brief the principal broker on slow insurers", null],
    ["Update the claims follow-up note", null]],
  "credit-analyst": [["Register the new motor claim with the insurer", 1],
    ["Chase the claims waiting for documents", 2],
    ["Send the claim status updates to clients", 3],
    ["Update the garage repair log", 1],
    ["Write the reply to the health administrator", 1]],
  "compliance-officer": [["Review the consent records due", 1],
    ["Check the open complaints log", 3],
    ["Check staff data-handling training records", 2],
    ["Update the client check rules", null],
    ["Answer the audit follow-ups", 3]],
  "aml-analyst": [["Client checks on new company clients", 1],
    ["Close the checks opened on Monday", 1],
    ["Check new group medical clients", "prj-onboarding"],
    ["Write the case notes for escalation", 1],
    ["Prepare the client checks refresher quiz", 2]],
  "finance-manager": [["Sign off the month-end journals", 1],
    ["Explain the commission variances", 3],
    ["Sign off supplier payments", 2],
    ["Review the premium accruals list", "prj-month-end"],
    ["Brief the principal broker on the forecast", 3]],
  accountant: [["Post the month-end accruals", "prj-month-end"],
    ["Match the October insurer commission statements", 2],
    ["Pay the supplier invoices due", 2],
    ["Prepare the commission variance schedule", 3],
    ["File the VAT working papers", 1]],
  "hr-manager": [["Prepare the October pay run", 1],
    ["Review joiner checklists", 2],
    ["Plan the appraisal timeline", 3],
    ["Renew the expiring visas", 2],
    ["Answer the probation reviews", 2]],
  "hr-officer": [["Finish the joiner checklist", 2],
    ["Update leave balances", null],
    ["Send the visa renewal reminders", 2],
    ["File the signed contracts", null],
    ["Book the fire safety briefing", null]],
  "it-manager": [["Sign off the broking system cut-over",
    "prj-core-upgrade"], ["Review open access requests", 2],
    ["Sign off the security patch plan", 3],
    ["Check the backup report", 1],
    ["Plan the Friday night window", "prj-core-upgrade"]],
  "systems-engineer": [["Apply the security patches", 3],
    ["Close the access requests", 2],
    ["Test the broking system upgrade rehearsal", "prj-core-upgrade"],
    ["Check the server alerts", 1],
    ["Update the network diagram", null]],
};

const workProjects: Record<string, string> = {
  "prj-month-end": "October premium and commission close",
  get "prj-core-upgrade"() { return term("coreUpgrade"); },
  get "prj-branch-refit"() { return `${placeShort("br-al-ain")} refit`; },
  "prj-onboarding": "Medical client onboarding review",
};

registerContent("broker", "labels", BROKER_EXTRA_LABELS);
registerContent("broker", "roleProfiles", roleProfiles);
registerContent("broker", "dailyTasks", dailyTasks);
registerContent("broker", "workProjects", workProjects);
