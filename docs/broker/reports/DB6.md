STATUS: DONE

# DB6: intel, governance and regulator (broker edition)

Branch `claude/broker-db6` (from broker-main with F0a, F0b, DB1, W5
merged). The controller told me mid-way that F0c owns "switch off the
bank-only intel modules" and "broker profile in the HR sector
pickers", so I removed my edits to those and left them (see "Left to
F0c"). No sub-agents were used (BROKER.md).

## Built

New files
- `packages/demo-data/src/broker-content/intel.ts`: the broker's
  overlays, registered under workforce id `broker` (one import line
  added to `broker-content/index.ts`).
- `packages/demo-data/src/intel-broker.ts`: accessors that return the
  shipped table itself unless the broker registered an overlay.
  Imported by its own path (`@payroll/demo-data/intel-broker`), because
  the demo-data barrel is frozen (kernel-registry test); it is
  re-exported by the door files `intel/people/data.ts`,
  `intel/pay/data.ts` and `demo/data/governance.ts`.
- `apps/web/src/tenant/keywords.ts`: `searchKeywords()`.
- Tests: `packages/demo-data/tests/broker-intel.test.ts` (10 tests),
  `apps/web/tests/unit/broker-intel.test.ts` (5 tests).

Edited (bank output byte-identical, shipped tables untouched)
- `intel-workforce.ts`: `regulatedForGrade` returns null when the
  active workforce registered `intel.regulated` (broker: no regulated
  individuals).
- `pension.ts`: `PENSION_NOT_COMPUTED.en` is a getter; broker reads the
  engine's emirate-neutral sentence. Comments in `pension.ts` and
  `compliance.ts` now say "bank, insurer or broker".
- Web read sites switched to the accessors: `intel/governance/LawPage`,
  `audit.ts`; `intel/pay/travel/Travel.tsx`; `intel/people/state.ts`,
  `Pulse.tsx`, `Survey.tsx`.
- `intel/workforce/WhatIf.tsx`: the "CBUAE has been notified" tick box
  is not listed for a broker.
- Search: `nav/indexModel.ts`, `shell/commands.ts`,
  `shell/CommandPalette.tsx`, `desk/concierge/Concierge.tsx` read
  keywords through `searchKeywords()`: for a broker the words "cbuae",
  "central bank", "authorised individual", "non-objection" and
  "banks insurers" are dropped from what search matches. Other tenants
  get the list unchanged.

## Bank string replaced -> broker version (overlay, bank unchanged)

Decision log (ids, dates, results unchanged)
- dc-001 "Hire two tellers for the ..." -> "Hire two motor producers for
  the Al Barsha office"; "Queue wait at the branch under 8 minutes at
  peak." -> "Client wait at the office under 8 minutes at peak.";
  "Median peak queue wait, branch report" -> "Median peak client wait,
  office report"
- dc-002 "Backfill a relationship manager role" -> "Backfill a senior
  medical account handler role"
- dc-003 "Promote a credit analyst to senior analyst" -> "Promote a
  claims officer to senior claims officer"; "Takes over two portfolios
  within 6 months." -> "Takes over two insurer accounts within 6
  months."; "Portfolios held, manager's note" -> "Insurer accounts held,
  manager's note"; learned -> "Took over three insurer accounts by
  month 5."
- dc-004 measure "Posting error rate, operations report" -> "Policy
  issuing error rate, operations report"
- dc-005 "Training budget raised for the digital programme" -> "...for
  the online renewals programme"; "Digital sign-up above 60 percent of
  customers by year end." -> "Online renewals above 60 percent of motor
  policies by year end."; measure -> "Online renewal share, monthly"
- dc-006 measure "Overtime hours; posting errors" -> "Overtime hours;
  policy issuing errors"

Alumni last job: Relationship officer -> Medical account handler;
Credit analyst -> Claims officer; Relationship manager -> Senior
medical account handler; Teller -> Motor producer (test pins these to
the broker label table, so a DB1 label change fails loudly).

Handover notes: wk-001 "Month-end card settlement checks" -> "Month-end
premium and commission checks" (insurer statements, not card scheme
file); wk-002 "Corporate client reviews: annual cycle" -> "Group medical
renewals: annual cycle" (role "Former medical account handler", "Medical
accounts" folder, voice note renamed); wk-003 "Branch cash order
calendar" -> "Office renewal desk calendar" (renewal batches, no cash or
armoured transport).

Systems IT closes: "Core banking" -> "Broking system".
Survey and pulse groups: "Retail and branches" -> "Motor sales and
offices"; "Corporate and credit" -> "Medical accounts and claims".
Regulated flags and the seeded ending: material-risk-taker and
authorised-individual flags -> none (`regulated: "none"`).
Business trip tr-1 "Credit committee visit" -> "Insurer meeting visit".
Law watch: "Central Bank rulebook / CBUAE rulebook" source dropped; a
broker entry "The regulator / Published rules for insurance brokers
(enter the address)" with no address is added (names no authority;
LawPage shows no link for an empty address).
Pension line (payslip, explain, checks): "...employed in Abu Dhabi may
fall under the Abu Dhabi pension fund..." -> the engine's sentence
"...may fall under a separate emirate pension fund..." (the broker's
offices are in Dubai). Still says the rate is confirmed with the fund
and not included in the figure. The Arabic line is parked and stays as
shipped (no Arabic written).

## Left to F0c (per the controller) and what F0c must still do

- `intel/people/modules.ts`: `exit.regulated` default off for a broker
  (and its settings row); its seeded flags are already empty here.
- `intel/workforce` types, modules and Settings: a broker profile
  (private-sector preset: regime MOHRE_50, no target, regulated roles
  off), no "bank defaults" button or CBUAE option for a broker, and a
  gate line without the CBUAE sentence (text in `modules.ts` for
  `intel.emiratisation` and `intel.whatif`). The emirati engine also
  warns `CBUAE_6_2025` for any profile other than sme
  (`intel/workforce/emirati.ts:164`): a broker profile must be excluded
  there. `emirati/data.ts sectorWord` and `words.json` need a broker
  noun if the regime ever reads "sector".
- Arabic: new i18n keys would need an Arabic entry (arabic-parity), so
  I added none.
- `intel/ops` sector list (D0b): not touched (OpsSector is DB7/F0a).
- `compliance.ts` label "Not confirmed yet" is neutral and the same for
  every company; whether the general Emiratisation rule applies to a
  broker needs an owner ruling (not invented).
- `intel-people.ts` (the Fit and Proper steps) is untouched: those
  screens are off for the broker through F0c.
- `tenant/say.ts` already gives the broker "the regulator" (F0a).

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0.
- `pnpm lines`: exit 1, only files I did not write:
  `broker-content/positions.ts:51,52` (DB1), earlier also
  `tests/broker-data.test.ts` (F0b) and `tenant/workforce.ts:15` (F0a).
  None of my files exceeds 80.
- demo-data: `npx vitest run` 84 files, 882 tests, exit 0.
- web unit: `npx vitest run tests/unit` 775 files, 9,612 passed,
  9 failed in 6 files, none mine, all from other branches on
  broker-main: boundaries (2), crm-boundary (3), crm-removal (1),
  messages, module-wiring-doc, style-rules (W5 `broker-comms` imports,
  module id, a colour in `comms.module.css`; W12a `quotebuilder/
  quotation.ts` in the crm lists). My `broker-intel` test and the
  kernel-registry barrel test pass.
- Golden shard, `E2E_PORT=4391 node scripts/e2e-shard.mjs golden
  --rebuild` (no GOLDEN_WRITE, own port, fresh build of this checkout):
  exit 0, `shard golden: passed {"passed":2} in 646s` (hr and gm walks,
  desktop). `apps/web/e2e/golden/*` is byte-identical (`git status`
  clean, no diff under e2e/golden). So the bank is proven unchanged,
  including the shell search, nav index and concierge keyword change.
- Typecheck on this branch: exit 0 (run after merging broker-main at
  2e6d6b31). Any broker-clients / broker-medical-claims typecheck
  errors the controller mentions arrived later on broker-main and are
  owned by X1; none is in a file I touched.
- No browser spec added: DB6 adds no module or page. The unit tests
  prove "bank unchanged" (identity of every accessor result for
  default, bank, insurer, construction) and "broker changed" (no bank
  word left in the seeds, law list, trips, pension line).
