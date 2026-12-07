STATUS: DONE (learning and talent content for the broker). One item is
not in this row and is unowned: see "Open" (talentx succession seed).

# DB4: learning and talent content for the broker

Branch claude/broker-db4, built on claude/broker-main with F0a, F0b and
DB1 merged (DB1 at 709ead85). Scope: wpd-talent.ts skills and courses,
wpd-templates.ts, the learning seeds, per BROKER-DEBANK.md.

## What was built

- `packages/demo-data/src/broker-content/learning.ts` (new). Registers
  four broker tables for the workforce id "broker" through DB1's
  `registerContent`: `talent.skills`, `talent.deptSkills`,
  `talent.courses`, `talent.plans`. Written in English only.
- `packages/demo-data/src/wpd-talent.ts`. Skills, department skills,
  courses and plans are read through DB1's `content(key, shipped)`, so
  the bank's tables are the fallback and do not change. Plans are an
  extra loop gated by `talent.plans` (empty for the bank).
- `packages/demo-data/src/wpd-templates.ts` and `time.ts`. The branch
  reader is "Office reader" for the broker, via `Term("office")`
  (DB1). The bank still says "Branch reader".
- `packages/demo-data/src/broker-content/index.ts`: one import line.
- `apps/web/src/learning/courses-broker.ts` (new). The broker's course
  catalogue (15 courses) and four paths. `courses.ts` (bank) is
  untouched.
- `apps/web/src/learning/model.ts`, `seed.ts`, `store.ts`. The store
  passes `broker: tenantConfig().sector.profile === "broker"` into
  `buildView`. The seeds take that flag and use the broker's department
  names, its claims course, and its certificate title. With the flag
  off, every rule is the bank's original.
- Tests: `packages/demo-data/tests/broker-learning.test.ts` (9) and
  `apps/web/tests/unit/broker-learning.test.ts` (4). Each shows the
  broker's words with the broker active, and the bank's tables with the
  bank active.

No new route, page, nav entry, feature switch or seat. No golden file,
test expectation or allow-list entry changed.

## Bank strings replaced, with the broker version

| Bank string (shipped) | Broker version | Where |
|---|---|---|
| Customer service (skill, family Branch) | Client service (family Office) | talent skills |
| Cash and counter control | Policy issuing and receipts control | talent skills |
| Credit analysis (family Credit) | Quotation and placement (family Sales) | talent skills |
| Client relationships (family Corporate) | same name, family Accounts | talent skills |
| Customer data protection (skill and course) | Client data protection | talent skills, courses |
| Credit analysis for dept credit | Claims handling (new skill) | DEPT_SKILLS |
| "<employer> induction" | Company induction | talent courses |
| Anti-money-laundering audience "Retail, corporate, operations, credit, compliance" | built from the broker's dept labels (Motor sales, Medical accounts, Operations, Claims, Compliance) | talent courses |
| Branch reader (device label and punch feed) | Office reader | wpd-templates, time.ts |
| Bank induction | Company induction | learning courses |
| Customer service excellence | Client service excellence | learning courses |
| Customer data protection | Client data protection | learning courses |
| Credit risk fundamentals (c-credit) | Claims handling basics (c-claims) | learning courses |
| Dept "Retail and branches" (seed rule) | "Motor sales" | learning seed |
| Dept "Credit and risk" (seed rule) | "Claims" | learning seed |
| Dept "Corporate banking" in the regulated set | "Medical accounts" | learning seed |
| Certificate "Credit analysis diploma" | "Claims handling course certificate" | learning seed |

New broker content (the bank has none): skills Claims handling and
Complaint handling; talent courses Motor cover basics, Medical plan
benefits, Claims handling basics, Complaint handling; learning courses
of the same names; learning path "Products and claims". Each broker
course has a plan row for the department that takes it.

## Decisions

1. The brief's "motor underwriting basics" is named "Motor cover
   basics". F0a's broker test bans "underwrit" from broker words (the
   broker sells and services cover; insurers underwrite).
2. Arabic is parked. Every broker course, path and about-line repeats
   its English in the Arabic field (`both()`); the bank's Arabic is
   unchanged. Flagged for the Arabic review.
3. The learning module does not import `@payroll/demo-data`. The
   boundary test (apps/web/tests/unit/boundaries.test.ts) allows only
   listed files, and an allow-list entry is not ours to add. The store
   reads the tenant sector instead. The first version imported it and
   failed that test; it was fixed in 09158719.
4. The broker's induction course is "Company induction", not
   `${EmployerNoun()} induction`: EmployerNoun returns the full broker
   name, which reads badly as a course title.
5. time.ts (DB7's file) got the same one-line change as wpd-templates
   (`${Term("office")} reader`). Without it the broker's punches would
   not match the office reader's feed. DB7 should make the identical
   edit, so the merge is clean.
6. Kept as shared bank text: "Sanctions screening essentials" (no bank
   word) and the staff certificate "Certified accountant, annual
   practice card" (a person's qualification, not a product claim).
   Flag for the claim-boundary check.
7. Not added: "Insurance conduct and fair treatment of clients", which
   D0a suggested. The DB4 row did not list it.

## Checks (real exit codes, final code)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 1: 5 lines over 80 characters, none in DB4 files. Inherited: apps/web/src/tenant/workforce.ts:15 (F0a) and packages/demo-data/tests/broker-data.test.ts:126, 127, 155, 161 (F0b). Not fixed here, to avoid conflicts in F0a/F0b files. |
| `packages/demo-data`: `npx vitest run` | exit 0; 83 files, 871 tests passed |
| `apps/web`: `npx vitest run tests/unit/broker-learning.test.ts tests/unit/learning-model.test.ts tests/unit/boundaries.test.ts tests/unit/tenant-broker.test.tsx` | exit 0; 4 files, 46 tests passed (broker-learning 4, learning-model incl., boundaries 6, tenant-broker incl.) |
| `apps/web`: `npx vitest run tests/unit` (whole folder) | exit 1; 774 files passed, 9598 tests passed, 1 skipped, 4 failed. The 4 are CRM tests: crm-boundary.test.ts (3) and crm-removal.test.ts (1). The same 4 fail on a clean checkout of origin/claude/broker-main (exit 1, run in a worktree), so they are not caused by DB4. The boundary test now passes (it failed on the first version, see decision 3). |
| Golden shard, desktop (`E2E_PORT=4391 node scripts/e2e-shard.mjs golden --project=desktop`) | exit 0; 2 passed in 647 s |
| Golden shard, phone | not run as a pass: the golden shard is desktop only by design (`scripts/e2e-shards.mjs` `project: "desktop"`; the spec skips other projects, "1440 x 900 only"). The phone run reported 2 skipped. |
| `git diff origin/claude/broker-main -- apps/web/e2e/golden` | empty (golden files unchanged) |

No browser specs were added: DB4 adds no module or page, only text on
existing pages. The brief's per-module browser specs apply to new
modules.

## Open

- **Unowned:** apps/web/src/talentx/succession/seed.ts carries bank
  wording ("Two branches", "Future branch managers", "Complete the
  branch cash controls course", branch-manager roles). Not in DB4's row.
  DB3 owns talentx/devplan. Nobody's row names succession. Needs
  assigning.
- apps/web/src/talentx/devplan/seed.ts ("Payment controls course"):
  DB3's row, not changed here.
- The wpd-talent.ts file-header comment still says the training records
  are "kept by the bank". It is a comment, not on screen.
- The DB1 mechanism was used as merged. No change to content-registry.

## Re-merge onto broker-main (controller request)

Merged origin/claude/broker-main at 92197bf6 (it now holds F0a, F0b,
DB1 and W5) into claude/broker-db4 (merge 47c3e388), as the controller
asked. The merge was clean. After it:

- `packages/demo-data` tests for the talent, template, content and
  broker-learning files: exit 0, 39 tests passed.
- `pnpm -r typecheck`: exit 1. The errors are all in other fixers'
  modules that came with broker-main: apps/web/src/broker-clients
  (detail.ts, model.ts) and broker-medical-claims (MedicalDetail.tsx,
  MedicalList.tsx, source.ts). DB4 does not change those files (checked
  with git diff against broker-main). Left for the controller.
- The earlier check results above were run before this merge.

## Second check after the merge (controller note on known failures)

Controller note: typecheck errors in apps/web/src/broker-clients and
apps/web/src/broker-medical-claims are known and owned by X1. Checked on
the merged state (551b6f85 and later):

- `pnpm -r typecheck`: exit 1, 11 errors. All 11 are in
  broker-clients (detail.ts, model.ts) and broker-medical-claims
  (MedicalDetail.tsx, MedicalList.tsx, source.ts, words.ts). Known, owned
  by X1. No other typecheck errors.
- `packages/demo-data` full `vitest run`: exit 0, 85 files, 885 tests.
- `apps/web` full `vitest run tests/unit`: exit 1, 208 of 781 files
  failed, 1464 tests failed. This is NOT limited to X1's folders. Causes
  seen in the run: (a) a kernel registration collision, "view "broker"
  is registered by both broker-compliance and broker-shell", which
  fails about 45 render and security files; (b) a demo-data import
  allow-list in boundaries.test.ts that broker-comms, broker-compliance,
  broker-medical-claims and others are not on; (c) timeouts; (d) the
  CRM tests (4) that also fail on the base. Two failing files were run
  on a clean checkout of origin/claude/broker-main (new head): the same
  failures (91 tests in purchase-req-render and clock-geo-security).
  So they come from broker-main, not from DB4.
- DB4's own tests pass in this run: broker-learning.test.ts (both),
  learning-model.test.ts, tenant-broker.test.tsx. No learning file
  appears in the boundary failure list.

So "everything else is green" is NOT true on broker-main as merged. The
controller should know this before relying on the unit folder.

