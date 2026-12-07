STATUS: NOT DONE: code and tests are finished, but the golden shard fails on the merge with origin/claude/broker-main 92197bf64 because of a W11/shell section clash on main (details under Checks); it passed on the earlier main

# DB2: OKR, goals and appraisal wording for the broker

Branch `claude/broker-db2`, built on `claude/broker-main` with F0a, F0b
and DB1's content mechanism merged. No sub-agents, no send_message
(BROKER.md). Skills: the session lists none of the named ones
(ui-consistency, vectorlab, superpowers, writing-quality, ...), so none
were loaded; this task has no screens, and the word rules were applied
by hand (no compliance or authority claims, "the regulator" only).

## What changed (bank content untouched)

Every shipped bank table stays where it was and is the fallback.

| File | Change |
|---|---|
| `src/okr.ts` | Shipped lists renamed `SHIPPED_*`; `okrSeed` picks the broker's `OkrContent` (key `"okr"`) via `content()`, else the shipped lists. Added exports: types `Kr`, `Ob`, `DeptRow`, `InitiativeRow`, `OkrContent`. Review text is now a function. |
| `src/wp2.ts` | `GOAL_TEMPLATES` became `SHIPPED_GOAL_TEMPLATES` read through `goalTemplates()` (`content("goalTemplates", ...)`) inside `goalsOf`. "Finish the branch induction" now reads `term("office")` (bank: "branch", unchanged). Type `GoalTemplates` exported. |
| `src/appraisal.ts` | "Customer focus" competency: `title`/`asks` are getters on `Term("client")` / `term("client")` (bank: "Customer focus", "customers"). |
| `src/appraisal-seed.ts` | Cycle name is a getter reading `content("apprCycleName", ...)`; training wishes read `apprTrainingChoices()`. |
| `src/appraisal-training.ts` (new) | `apprTrainingChoices()`: shipped list, broker override. Own file because the barrel is frozen (kernel-registry test). |
| `src/broker-content/okr.ts` (new) | Broker objectives, department objectives, quarterly and personal objectives, closed quarter, initiatives, Q3 review. |
| `src/broker-content/goals.ts` (new) | Broker yearly goals for the 9 departments (3 each). |
| `src/broker-content/appraisal.ts` (new) | Training list and cycle name. |
| `src/broker-content/index.ts` | 3 import lines appended. |
| `apps/web/src/people/appraisal/SelfForm.tsx`, `src/demo/data/appraisal-rules.ts` | The self-review course checklist read a hard-coded bank list ("Customer conversations", ...); it now calls `apprTrainingChoices()` (via the existing data seam, subpath import), so it matches the seed. |
| `tests/db2-okr-goals.test.ts` (new) | Broker: no bank word anywhere in the OKR, goals, appraisal and review text; broker strings present; every objective, key result, initiative and goal id equals the bank's; goal links resolve; non-money figures stay under 1,000. Bank, default and insurer: the old strings are all still there. |

All ids, goal links and people are kept (the department objectives,
check-ins and tests point at them). The broker's department keys read
as: retail = Motor sales, corp = Medical accounts, ops = Operations,
credit = Claims.

## Bank strings replaced and their broker version

OKR company objectives
- "Serve every customer faster and better" -> "Serve every client faster and better"
- "Customer queries solved the same day" -> "Client queries solved the same day"
- "Average wait time in branches" -> "Average wait for a client on the phone"
- "New customer deposits this year" (money 250,000,000) -> "New policies placed this year" (count, target 900, now 780)
- "The board set its own target for Emirati colleagues..." -> "Management set its own target..."
- "Move more customers to digital banking" -> "Move more clients to online renewals"; why "Online renewals are faster for clients and cheaper to run."
- "Customers active on the mobile app" -> "Clients active on the client app"
- "Branch transactions moved to digital channels" -> "Renewals completed online"
- "New savings accounts opened" -> "New motor policies placed"
- "Keep risk and control strong" -> "Keep conduct and records strong"; why uses "the regulator or a client"
- "AML alerts closed within 3 days" -> "Client check alerts closed within 3 days"
- "Regulatory returns filed on time" -> "Returns to the regulator filed on time"
- "Credit files reviewed within 5 days" -> "Claims filed with the insurer within 2 days"
- "Run a sound and efficient bank" -> "Run a sound and efficient brokerage"
- "Payments sent before the daily cut-off" -> "Premiums remitted to insurers before the cut-off"
- "Cost to income ratio" (down 56 -> 50) -> "Commission income as a share of plan" (up 70 -> 100, now 94)

Department objectives
- "Report clearly to the board and the regulator" -> "...to the owners and the regulator"
- "Serve branch customers the same day" -> "Serve motor clients the same day"
- "Onboard corporate clients well and on time" -> "Onboard company medical clients well and on time"
- "Pay on time and settle fast" -> "Collect premiums and remit to insurers on time"
- "Review credit quickly and carefully" / "...protect the loan book" -> "Follow every claim up quickly and carefully" / "...protect the client's cover"
- "Stay ahead of financial crime risk" -> "Stay ahead of conduct and financial crime risk"
- "Keep digital channels secure and running" -> "Keep client channels secure and running"

Quarterly, personal and closed objectives
- "Clear the October reconciliation breaks" -> "Clear the October insurer statement breaks"; "Unmatched bank lines older than 5 days" -> "Unmatched statement lines older than 5 days"
- "Get the branches ready for the year-end rush" / "busiest month at the counter" -> "Get the offices ready for the renewal rush" / "busiest month for motor renewals"
- "Staff trained on the new queue app" -> "...new renewals screen"; "Cash counting incidents in the quarter" -> "Policy issuing errors in the quarter"
- "Onboarding steps done in the digital portal" -> "...in the client portal"
- "Cut payment errors..." / "Payments returned because of my errors" / "Payments checked twice" -> "Cut remittance errors..." / "Remittances returned..." / "Remittances checked twice..."
- "Give the team one clear way to match bank lines" -> "...match statement lines"
- "Patch the core systems..." -> "Patch the broking system..."; "...fewer customers notice an outage" -> "...fewer clients..."
- "Clear the watch-list backlog" / "Watch-list accounts waiting for review" -> "Clear the old claims backlog" / "Open claims waiting for an insurer reply"
- "Move payment checks to the new screen" and its key results -> "Move premium checks to the new screen", "Premium receipts checked...", "Manual premium checks removed"
- "Open more savings accounts at the counter" / "New savings accounts opened in the quarter" -> "Place more motor renewals at the office" / "Motor renewals placed in the quarter"
- "Meet my yearly payment and reconciliation targets" -> "...collection and reconciliation targets"
- Initiatives: "Ask <bank> for the three oldest unmatched lines" -> "Ask each insurer for the three oldest unmatched statement lines"; "card settlements" -> "insurer commission statements"; "Move cheque deposits to the app" -> "Move renewal reminders to the client app"; "Patch the card switch test system" -> "Patch the broking system test environment"; "Run two queue app sessions per branch" -> "Run two renewals screen sessions per office"
- Q3 review: payment checks / savings accounts 118 of 150 -> premium checks / motor renewals 118 of 150, decisions reworded

Goal templates (`wp2.ts`)
- retail: "Customer queries..." -> "Client queries..."; "New savings accounts opened" 600 accounts -> "New motor policies placed" 600 policies; "Counter errors corrected the same day" -> "Policy issuing errors corrected the same day"
- corp: "New corporate clients onboarded" -> "New company medical clients onboarded"; "Credit applications sent complete" -> "Placement requests sent to insurers complete"
- ops: "Payments sent before the daily cut-off" -> "Premiums remitted to insurers before the cut-off"; "Archive requests answered in a day" -> "Policy file requests answered in a day"
- credit (Claims): "Credit files reviewed within 5 days" -> "Claims filed with the insurer within 2 days"; "Watch-list accounts reviewed each month" -> "Open claims followed up each month"; "Model data checks completed" -> "Claim file checks completed"
- compliance: "AML alerts..." -> "Client check alerts..."; "Staff trained on AML rules" -> "Staff trained on client check rules"; "Regulatory returns..." -> "Returns to the regulator filed on time"
- it: "Core system availability" -> "Broking system availability"
- exec, fin, hr: kept (already neutral)

Appraisal
- "Customer focus" / "Are customers and internal clients served well and kindly?" -> "Client focus" / "Are clients and internal clients served well and kindly?"
- "Branches and operations review, Q4 2026" -> "Offices and operations review, Q4 2026"
- Training wishes: "Customer conversations" -> "Client conversations"; "Risk and controls refresher" -> "Insurance conduct refresher" (also the self-review checklist in the web app)
- Probation goal "Finish the branch induction" -> "Finish the office induction"

## Decisions

- Counts stay under 1,000 (the shipped `okr.test.ts` rule for every non-money figure), so "New policies placed" is 900, not D0a's 12,000.
- AML: the owner has not ruled on broker duties, so the lines are renamed to the neutral "client check" (the broker's own job word for that seat) and "the regulator"; no rule, authority or fine is named. The Emirati objective is kept as generic UAE wording; DB6 owns its sector rule.
- Appraisal "Represents ..." competency and the OKR "why" lines read `theEmployer()`; with the real Sahra tenant words they read the company name (the test uses the same words).

## Checks (real exit codes)

- `packages/demo-data`: `npx tsc --noEmit` 0; `npx vitest run` 83 files, 866 tests pass (includes okr, wp2, appraisal, words-lazy, content-mechanism and the new test).
- `apps/web`: `npx tsc --noEmit` 0; the appraisal, okr, boundaries, module-state, kernel-registry tests pass. The full `tests/unit` run (773 files) had 5 failures, none from DB2: `crm-boundary` x3 and `crm-removal` x1 (the offending path is `apps/web/src/quotebuilder/quotation.ts` importing `@payroll/engine/crm`, W12's file; DB2 touches no CRM file) and `kernel-registry` "barrel is frozen" (mine: fixed by moving the export to its own file; re-run passes).
- `pnpm lines`: no line of DB2's files is over 80. It fails on others' files already on the branch: `packages/demo-data/tests/broker-data.test.ts:155,161` and `apps/web/src/tenant/workforce.ts:15` (F0a/F0b).
- Golden shard (`node scripts/e2e-shard.mjs golden`, never GOLDEN_WRITE, golden files untouched):
  - On DB2 + `claude/broker-main` at 51c9f5daa (F0a, F0b, DB1 positions): exit 0, 2 passed, run twice. No golden line added.
  - On DB2 + `claude/broker-main` at 92197bf64 (adds W11 and others): exit 1, 0 passed, 1 failed (hr, 10.0 min test timeout; gm not reached). Cause, found with a console probe: the bank's home page crashes ("This page could not open") with `Error: section "broker" is registered by both broker-compliance and broker-shell`. Both registrations come from `claude/broker-main` (`apps/web/src/broker-compliance/areas.ts` and `broker-shell/module.ts`); DB2's whole web diff against `origin/claude/broker-main` is two files, `people/appraisal/SelfForm.tsx` and `demo/data/appraisal-rules.ts`, which neither touch navigation. So this is a main-branch defect the controller must fix (one owner of the "broker" section); DB2 needs no change. After that fix, the golden shard must be re-run on the merge.
- Merged state at 92197bf64: demo-data 85 files, 880 tests pass. Web `tsc` shows errors only in `src/broker-medical-claims` (`ClaimStatus` not exported by `broker/types`), also on main, none in DB2 files.

## Open

- No "Central Bank" text was found under `packages/tenant`; DB6 should still check `tenant/say.ts` if it exists on its branch.
- Arabic for the changed OKR, goal and course strings is not written (Arabic is parked).
