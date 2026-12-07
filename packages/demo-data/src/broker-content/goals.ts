import { registerContent } from "../content-registry";
import type { GoalTemplates } from "../wp2";

/**
 * The broker's yearly goals for each department (DB2). Same keys and
 * the same three slots per department as the shipped table (goal ids
 * are built from the department key and the slot), so every key result
 * and appraisal that points at `goal-retail-2` still resolves; only the
 * words and the targets are a broker's. Departments by key: retail is
 * Motor sales, corp is Medical accounts, ops is Operations, credit is
 * Claims. "Regulator" is the neutral word; no rule or authority is named.
 * FICTIONAL.
 */
const GOALS: GoalTemplates = {
  "dept-exec": [["Management reports on time", 100, "%"],
    ["Regulator queries answered in 5 days", 95, "%"],
    ["Staff engagement score", 75, "%"]],
  "dept-retail": [["Client queries solved the same day", 95, "%"],
    ["New motor policies placed", 600, "policies"],
    ["Policy issuing errors corrected the same day", 98, "%"]],
  "dept-corp": [["New company medical clients onboarded", 18, "clients"],
    ["Client reviews held on schedule", 90, "%"],
    ["Placement requests sent to insurers complete", 95, "%"]],
  "dept-ops": [["Premiums remitted to insurers before the cut-off", 99,
    "%"], ["Reconciliation breaks cleared in 2 days", 95, "%"],
    ["Policy file requests answered in a day", 90, "%"]],
  "dept-credit": [["Claims filed with the insurer within 2 days", 92, "%"],
    ["Open claims followed up each month", 100, "%"],
    ["Claim file checks completed", 4, "checks"]],
  "dept-compliance": [["Client check alerts closed within 3 days", 95,
    "%"], ["Staff trained on client check rules", 100, "%"],
    ["Returns to the regulator filed on time", 100, "%"]],
  "dept-fin": [["Month-end closes within 5 working days", 95, "%"],
    ["Supplier invoices paid on time", 97, "%"],
    ["Budget variances explained", 100, "%"]],
  "dept-hr": [["Pay runs signed off before the cut-off", 100, "%"],
    ["Joiner checklists done within 30 days", 95, "%"],
    ["Appraisal forms finished on time", 100, "%"]],
  "dept-it": [["Broking system availability", 99, "%"],
    ["Access requests closed in 2 days", 95, "%"],
    ["Security patches applied on time", 100, "%"]] };

registerContent("broker", "goalTemplates", GOALS);
