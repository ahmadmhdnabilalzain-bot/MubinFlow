STATUS: DONE: the DB7 list is built and verified; golden passes on the integrated branch. Open item 2 (device label, outside the list) and other fixers' boundary-test failures are listed below.

# DB7: office and operations wording (broker edition)

Branch: `claude/broker-db7`, from `claude/broker-main` with F0a, F0b and DB1 merged.
Mechanism: DB1's `content(key, shipped)` for bespoke wording; a new helper
`officeWords()` (packages/demo-data/src/office-words.ts) for the generic
"branch" / "office" word, read from the workforce term `office` (bank
"branch", broker "office"). Arabic uses the same placeholders with the
Arabic words (فرع / مكتب) through `officeWordsAr()`.

## What was built

Bank string -> broker string. Bank output is unchanged (verified, below).

| Area | File | Bank | Broker |
|---|---|---|---|
| Shift | shifts-core.ts (S-SAT) | Saturday counter | Saturday desk |
| Pattern | shifts-core.ts | Branch rotation, 3 weeks | Office rotation, 3 weeks |
| Pattern | shifts-core.ts | Split counter | Split desk |
| Pattern | shifts-core.ts | Payments cut-off, 2 weeks (+ note "payments cut-off") | Premium cut-off, 2 weeks (+ "premium cut-off") |
| Rule label | shifts-seed.ts | Counter, opening / busy hours / closing | Front desk, opening / busy hours / closing |
| Rule label | shifts-seed.ts | Customer service | Client service |
| Rule label | shifts-seed.ts | Payments desk, morning / cut-off hours | Premium desk, morning / cut-off hours |
| Role word | shifts-seed.ts ROLE_WORD | Customer service; Payments desk | Client service; Premium desk |
| Open shift | shifts-seed.ts os-1 | Saturday morning counter for salary-day queues | Saturday morning desk for the renewal rush |
| Open shift | shifts-seed.ts os-3 | Month-end payments cut-off | Month-end premium cut-off |
| Loan note | shifts-seed.ts | Covered the counter ... | Covered the front desk ... |
| Cover reason | shifts-cover.ts | Same branch, free to change shift; another branch | Same office ...; another office |
| Shift template | time.ts | Branch day | Office day |
| Device label | time.ts punches | Branch reader | Office reader |
| Uniform | intel-ops.ts | Branch blazer; Branch scarf or tie | Office blazer; Office scarf or tie |
| Contractor work | intel-ops.ts | Branch fit-out supervisor | Office fit-out supervisor |
| Analysis dimension | wpe-payroll-extras.ts | Branch | Office |
| Custom field group / help | wpe-payroll-extras.ts | Branch staffing; Helps plan branch cover. | Office staffing; Helps plan office cover. |
| Notice | wp10.ts | {name} moves branch | {name} moves office |
| Sample request | fill-requests.ts | Branch holiday cover; Who covers my branch...; I decide leave for my branch. (x2) | Office holiday cover; ...my office...; ...my office. |
| Pay group | pay.ts | Branches, monthly | Offices, monthly |
| IT reason | wpg-it.ts | Working from the branch | Working from the office |
| IT target | wpg-it.ts | Shared folder: Credit; Shared folder: Branch forms; Credit workflow; Payments desk; Core banking (read only) | Shared folder: Placement; Shared folder: Office forms; Placement workflow; Premium desk; Policy system (read only) |
| Shifts screens (i18n en + ar) | apps/web/src/i18n/en|ar/swShifts.ts | "branch", "Branch" in 21 keys | {office}, {Office}, {offices}, {Offices}, {a} placeholders filled per workforce |

Keys read with `content()` (registered in packages/demo-data/src/broker-content/office-ops.ts,
prefix `db7.`): shift S-SAT, patterns, rule labels, role words, open-shift
reasons, loan desk word, IT folders and systems, IT desk word. Everything
else uses `officeWords()`.

Shared-file touches (all additive or minimal):
- apps/web/src/i18n/t.ts: `officeVars(lang)` added to the placeholder fill (only the names above; nothing else changes).
- apps/web/src/tenant/workforce.ts (the allowlisted web adapter for demo-data): re-exports `officeWords`, `officeWordsAr`. Not imported from i18n directly, because tests/unit/boundaries.test.ts allows demo-data imports only in listed files.
- packages/demo-data/src/broker-content/index.ts: one import line (`./office-ops`).
- apps/web/tests/unit/tenant-forbidden.baseline.json: two entries removed, `catalogue najma|mirsal: en:swShifts.sfNoAccess`, because this change cleaned them (the test requires it). No entry added.
- packages/demo-data/src/wpg-it.ts: `IT_TARGETS` is now a function. The name is kept so the frozen barrel export list (kernel-registry test) still passes.

Arabic: the shifts Arabic words are replaced by the same placeholders
(فرع -> {office}, فروع -> {offices}). Both words are masculine, so
the grammar is kept. The bank's Arabic renders exactly as before.

## Open items (not done)

1. Ten swShifts keys still say "branch" for the broker. Their English is
   singular ("Branch pay", "Branch reports", "Branch managers sign off",
   ...) while the Arabic is plural. The catalogue test requires the same
   placeholders in English and Arabic, so the English cannot take a
   placeholder without changing the bank's Arabic plural, which the brief
   forbids ("the bank ... does not change at all"). They are reverted to
   their original wording. Keys: bpTitle, bpStepBranch, bpCalNote,
   bpConHelp, bpConDoneWhy, ptNoEdit, ppSplitHelp, rpTitle, rpChgNote,
   paTabPay. Decision needed from the owner or controller: (a) singularise
   the bank's Arabic for these ten (a bank copy change), or (b) accept the
   wording for the broker, or (c) set the owner's preferred broker title.
2. The device list (`wpd-templates.ts`, `DEV "dev-branch"`, "Branch reader")
   is not in DB7's list. `punches()` now says "Office reader" for the broker
   (time.ts), so the two can disagree on the broker's devices. Needs the owner
   of wpd-templates.ts (DB5 or DB8) to change the device label with `officeWords()`.
3. App side, "teller" (shifts/OpenShifts.tsx:183, desk/midday/seed.ts:17,
   postings/skills.ts:33): these are role and job KEYS, not wording. The
   visible label comes from jobLabel() ("Motor producer" for the broker).
   Renaming the key would break the bank, so no change was made.
4. Not changed, as they are generic or out of list: shifts-pay.ts (comments and
   type names only), the payroll "bank" words, staff loans and advances.
5. Arabic is parked by the owner (BROKER-PHASE1). The Arabic broker words
   (مكتب / مكاتب) are only the placeholder substitution, not new prose.

## Tests added

- packages/demo-data/tests/office-ops.test.ts: 7 tests. Bank keeps its
  counter, desk, branch and uniform words; broker gets office, front desk
  and premium desk words; no broker shift or rule label keeps a counter,
  branch or customer word; IT targets and reasons.
- apps/web/tests/unit/office-i18n.test.ts: 3 tests. English bank words
  unchanged; broker English uses "office" with the right article; Arabic
  bank word unchanged, broker Arabic word مكتب.

## Checks (real exit codes)

| Check | Command | Result |
|---|---|---|
| Typecheck | `pnpm -r typecheck` | exit 0 (all packages Done) |
| Line length | `node scripts/check-line-length.mjs` (pnpm lines) | exit 0, "line length ok (max 80)" |
| Demo-data unit | `cd packages/demo-data && npx vitest run` | 83 files, 869 tests passed |
| Web unit, whole folder | `cd apps/web && npx vitest run tests/unit` | 772 files passed; 2 files failed (4 tests), all CRM boundary, see inherited failure below. 9597 tests passed |
| Touched web tests | i18n, arabic-parity, boundaries, tenant-forbidden, kernel-registry, office-i18n | all passed |
| Golden shard (no GOLDEN_WRITE), desktop | `E2E_PORT=4321 node scripts/e2e-shard.mjs golden -- --trace off` | exit passed: 2 passed (hr, gm), 11.0 min |
| Golden shard, phone | same, `--project=phone` | the golden text spec is desktop-only ("1440 x 900 only"), so both tests skipped; the shard prints "failed {skipped:2}" for a skipped-only run. Not a failure of content |
| Bank shifts specs | `E2E_PORT=4321 pnpm exec playwright test e2e/shifts.spec.ts e2e/shift-rotation.spec.ts --project=desktop --workers=1 --trace off` | 12 passed |
| Golden files | `git diff origin/claude/broker-main HEAD -- apps/web/e2e/golden` | 0 lines (byte-identical) |

Headline figures: the golden text walks (hr, gm) pass unchanged, so the bank's
figures are unchanged. (The shard checks the text of the bank walk.)

Inherited failures, not DB7 (present on claude/broker-main):
- tests/unit/crm-boundary.test.ts (3 tests) and tests/unit/crm-removal.test.ts (1 test):
  apps/web/src/quotebuilder/quotation.ts imports "@payroll/engine/crm"
  (on claude/broker-main, from the W12b merge). Owner of W12b must fix.
- Formatting-only fixes made on this branch so `pnpm lines` passes:
  packages/demo-data/tests/broker-data.test.ts (3 long lines wrapped, no
  expectation changed) and apps/web/src/tenant/workforce.ts (one comment
  line wrapped, from F0a).

Process notes:
- No sub-agents were used (BROKER.md: "No sub-agents").
- A 10-test unit run (`tests/unit/i18n.test.ts` and `office-i18n`) overlapped the phone golden run for about a minute. Only that one shard was running; it is recorded here for the one-test-process rule.

## Commits (claude/broker-db7)

- 0a3d3b0d7 DB7: office and operations wording for the broker
- ab23b64e3 DB7: office wording in the shifts catalogue, IT lists and baseline cleanup
- 10059ab17 DB7: web test for the shifts place-of-work words
- 3b2124560 DB7: keep Arabic shifts lines within 80 characters
- (this commit) DB7: report and formatting-only line fixes

## Update: merge of claude/broker-main (92197bf64)

Merged the controller's broker-main into this branch (commit 86e368452).
Conflicts: `packages/demo-data/tests/broker-data.test.ts` (took main's
wrap) and `apps/web/src/tenant/workforce.ts` (took main's comment; kept
the DB7 re-export of `officeWords` and `officeWordsAr`).

Checks after the merge:
- `pnpm -r typecheck`: exit 1. The 11 errors are all in
  `apps/web/src/broker-clients/` (5) and `apps/web/src/broker-medical-claims/`
  (6). Known, owned by X1, as the controller stated. Nothing else fails.
- `node scripts/check-line-length.mjs`: exit 0.
- Demo-data unit tests: 85 files, 883 tests pass.
- Web, touched tests (i18n, office-i18n, arabic-parity): pass.
- Web, `boundaries`, `kernel-registry`: fail on new modules from other
  fixers (`broker-comms`, `broker-compliance` and others are not yet in
  the allowlists and section registry). Not DB7 files. Owned by their fixers.


## Update: controller decision on open item 1 (ten swShifts keys), and broker-int

Done as instructed. Merged origin/claude/broker-int (conflicts in
broker-content/index.ts and time.ts, both resolved keeping both imports and
DB7's office reader). The ten keys now share placeholders in English and
Arabic. Arabic has fixed forms per name, so the bank's Arabic is
unchanged:

- `{siteT}` (Branch|Office; ar فروع), `{siteL}` (branch|office; ar فروع),
  `{siteS}` (branch|office; ar فرع), `{aSite}` (a branch|an office; ar فرع).
- The Arabic word is the bank's word for every company (officeWordsAr is
  constant, parked language), so Arabic reads the same for the broker.
- Bank check: every key of the English and Arabic catalogues, with the bank
  values filled in, equals the original catalogue text (whitespace aside).
- Six baseline entries (najma and mirsal: bpStepBranch, bpCalNote, ptNoEdit)
  removed as cleaned. Nothing added.

Checks (this update):
- `pnpm -r typecheck`: exit 1. Errors now in apps/web tests:
  broker-client.test.ts, broker-clients.test.ts (named by the controller),
  broker-insights.test.ts and broker-medical-claims.test.ts (not named). Not
  DB7. Owners to fix.
- `node scripts/check-line-length.mjs`: exit 0.
- Demo-data unit tests: 89 files, 915 tests pass.
- Web i18n, office-i18n, arabic-parity, tenant-forbidden: pass. Shifts and time
  unit tests (7 files, 50 tests): pass.
- Golden shard, desktop: FAILED on hr at load. Cause: the app shows
  "This page could not open" on every route. Console:
  `section "broker" is registered by both broker-compliance and broker-shell`.
  This is on claude/broker-main itself (apps/web/src/broker-compliance/areas.ts
  and broker-clients/areas.ts both use section "broker"), so it is not DB7's
  code. The golden text cannot be checked until that is fixed. Last golden
  run that passed (hr and gm) was on 03d4a5b0f, before the broker-main and
  broker-int merges. The golden files are untouched.


## Update: X1 fix merged, golden passes (DONE)

Merged origin/claude/broker-x1 (commit 47ae32405 is an ancestor of this
branch). The duplicate section "broker" crash is gone.

- Golden shard, desktop, no GOLDEN_WRITE: 2 passed (hr 5.8m, gm 5.3m).
  The golden files are byte-identical to broker-main.
- `pnpm -r typecheck`: exit 0.
- `node scripts/check-line-length.mjs`: exit 0.
- Demo-data unit tests: 91 files, 922 tests pass.
- Web unit, touched set (i18n, office-i18n, arabic-parity, tenant-forbidden,
  kernel-registry, shifts and time): pass, except two boundary tests
  (`boundaries.test.ts`: demo-data-only-in-adapter; `no-other-workspace-imports`).
  Their failing files are from other fixers: src/broker-docs/*, src/mailmerge/*.
  No DB7 file is in those lists.
- Open item 2 (the device label "Branch reader" in wpd-templates.ts) is still
  outside DB7's list. It needs the owner of that file.
