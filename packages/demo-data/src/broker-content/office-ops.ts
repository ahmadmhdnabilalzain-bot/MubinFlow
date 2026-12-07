/**
 * Broker content, area "office and operations" (DB7).
 *
 * Shift, desk, pattern and sample-request wording the bank says in
 * branch terms. The broker's office desk is not a bank counter. Keys
 * are read with `content(key, shipped)` where the text is built; the
 * bank's shipped wording stays in the owning module.
 */
import { registerContent } from "../content-registry";

const W = "broker";

// shifts-core.ts: shift and pattern names and notes
registerContent(W, "db7.shift.S-SAT", "Saturday desk");
registerContent(W, "db7.pattern.P-ROT3", "Office rotation, 3 weeks");
registerContent(W, "db7.pattern.P-SPLIT", "Split desk");
registerContent(W, "db7.pattern.P-PAYLATE", "Premium cut-off, 2 weeks");
registerContent(W, "db7.pattern.P-PAYLATE.note",
  "Thursday late every other week for the premium cut-off.");

// shifts-seed.ts: coverage rules, roles and open shifts
registerContent(W, "db7.rule.teller-opening", "Front desk, opening");
registerContent(W, "db7.rule.teller-busy", "Front desk, busy hours");
registerContent(W, "db7.rule.teller-closing", "Front desk, closing");
registerContent(W, "db7.rule.service", "Client service");
registerContent(W, "db7.rule.payments-morning", "Premium desk, morning");
registerContent(W, "db7.rule.payments-cutoff",
  "Premium desk, cut-off hours");
registerContent(W, "db7.role.service", "Client service");
registerContent(W, "db7.role.payments", "Premium desk");
registerContent(W, "db7.open.os-1",
  "Saturday morning desk for the renewal rush");
registerContent(W, "db7.open.os-3", "Month-end premium cut-off");
registerContent(W, "db7.desk", "front desk");

// wpg-it.ts: IT request target folders and systems
registerContent(W, "db7.it.folder-credit", "Shared folder: Placement");
registerContent(W, "db7.it.workflow-credit", "Placement workflow");
registerContent(W, "db7.it.desk", "Premium desk");
registerContent(W, "db7.it.core", "Policy system (read only)");
