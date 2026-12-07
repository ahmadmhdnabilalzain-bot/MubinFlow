STATUS: NOT DONE: the golden shard and the app unit suite fail on the merged claude/broker-main (view id "broker" registered by both broker-compliance and broker-shell). The DB3 content is complete and its own tests pass; the bank golden walk cannot be verified until that collision is fixed (owner: the broker-compliance / broker-shell owners, not DB3).

# DB3: hiring words (de-bank)

Branch `claude/broker-db3`. Built on `origin/claude/broker-main`, with
`broker-f0a`, `broker-f0b` and `broker-db1` (709ead85) merged in. No
sub-agents. Nothing pushed to any other branch.

## What changed

Mechanism (DB1), used as designed:
- `packages/demo-data/src/hiring-words.ts` (new): `hiringWord(id,
  shipped)` for one text, `hiringTable(key, shipped)` for a table. Both
  return the bank's shipped value unless the broker is active.
- `packages/demo-data/src/broker-content/hiring.ts` (new, one area file):
  registers `hiring.words`, `hiring.duties`, `hiring.must`,
  `hiring.nice`, `hiring.skills`, `hiring.cvs`, `hiring.samples`,
  `hiring.devplan` for workforce `broker`. One import line added to
  `broker-content/index.ts`.

Demo data (bank text kept as the fallback at each call site):
- `packages/demo-data/src/wpe-hiring.ts`: seat notes (4) read lazily;
  two request event texts; the GM title in event lines; duty, must and
  nice tables read through `hiringTable`.
- `packages/demo-data/src/wp3.ts`: requisition notes (2); interview
  feedback by `cand.<candId>.i<n>` (5); the joiner "induction" step (1).

App:
- `apps/web/src/recruiting/ats/words-en.ts`: five words become getters
  (two sample labels, three "General Manager" office rules).
- `apps/web/src/demo/data/recruiting-cv.ts`: `skillsFor` reads the
  table; new accessors `seededCvOf` and `sampleCvs`. The bank constants
  stay exported, so existing tests are unchanged.
- `apps/web/src/recruiting/rank/view.ts`, `ats/CvReader.tsx`: use the
  accessors.
- `apps/web/src/demo/data/hiring.ts` (already on the demo-data adapter
  list): re-exports `hiringWord` and `hiringTable`. The app-side files
  import through it, so the boundary test's list of demo-data importers
  is unchanged.
- `apps/web/src/recruiting/access.ts`: the access reason "General
  manager" reads "Principal broker" for the broker.
- `apps/web/src/talentx/devplan/seed.ts` and `state.ts`: `devplanSeed()`
  returns the bank's `SEED` unless the broker is active, when the title,
  measure or note of six events is reworded by event id. The events
  themselves are unchanged.

## Bank strings replaced (bank text -> broker text)

| Where | Bank | Broker |
|---|---|---|
| seat req-002 note | Replaces the relationship manager who left | Replaces the senior medical account handler who left |
| seat pos-new-1, pos-new-2 | ...2027 lending plan | ...2027 growth plan |
| seat pos-new-3 | Waiting for the General manager to confirm... | Waiting for the principal broker to confirm... |
| request hreq-002 event | The client book needs cover from December | The medical accounts need cover from December |
| request hreq-005 event | the team covers two branches | the team covers two offices |
| event author title (gm) | General manager | Principal broker |
| requisition req-002 note (wp3) | resigning relationship manager | resigning medical account handler |
| requisition req-003 note | 2027 lending plan | 2027 growth plan |
| interview cand-001, i2 | Counted cash without errors | Quoted a motor policy without errors |
| interview cand-004, i1 | Strong corporate book | Strong medical account book |
| interview cand-004, i2 | Panel agreed with the GM | Panel agreed with the principal broker |
| interview cand-008, i1 | Knows <employer>'s credit forms | Knows the claims forms |
| interview cand-009, i1 | Strong on ratios | Strong on premium figures |
| interview cand-011, i1 | Not enough credit experience | Not enough claims experience |
| joiner step "induction" | Branch induction with the <job> | Office induction with the sales team manager |
| duties (9 families) | e.g. Serve customers at the counter... | e.g. Quote and place motor and medical cover with the insurers on the panel... |
| must-haves | Two years at a bank counter | Two years in motor or medical sales |
| must-haves | Three years of credit analysis | Three years of claims handling |
| must-haves | Two years in <employer> operations | Two years in insurance or broking operations |
| must-haves | Five years in <corporate dept> | Five years in medical insurance or health accounts |
| nice-to-haves | Has sold savings products | Has sold motor or medical cover |
| nice-to-haves | Knows trade finance | Knows group medical plan design |
| nice-to-haves | Has worked with SME lending | Has worked with motor or medical claims |
| nice-to-haves | Has run <core system> | Has run a broking system |
| nice-to-haves | Has worked at a bank | Has worked at an insurer or a broker |
| skills, relationship-manager | corporate banking, cash management, trade finance, Arabic | medical cover, group medical, client book, renewals, insurer panel |
| skills, credit-analyst | IFRS 9, risk, cash flow, Arabic | claims handling, policy wordings, medical claims, reserves |
| skills, teller | cash handling, KYC, counting | motor cover, quoting, vehicle documents |
| skills, fallback | Arabic | English |
| sample CV rm (Karim Nassar) | corporate banking relationship manager | medical account handler, group medical cover |
| sample CV Arabic (id sample-arabic) | Arabic-script name and text | motor producer, English only (the id is internal) |
| seeded CVs cand-004, 005, 006, 007, 008, 010, 016, 017 | banking CVs | broker CVs with the same names and contact lines |
| sample label rm | relationship manager | medical account handler |
| sample label Arabic | Arabic name | motor producer |
| office rules (save.office, w.read, slot.office) | the General Manager | the principal broker |
| access reason | General manager | Principal broker |
| devplan dseed-3 | Take on the cash-up review; measure about no variance | Take on the claims review; measure about open errors |
| devplan dseed-9 note | cash-up review paused while the new counter is installed | claims review paused while the new office system is installed |
| devplan dseed-19 | Grow the small business credit book; credit review | Grow the small business medical book; renewal review |
| devplan dseed-21 course | Credit risk for relationship managers | Claims assessment for account handlers |

Not changed (checked): `recruiting/words.ts` prints `${p.bank}`, which is
the company's own name (the broker's name under the broker); the "Bank
account details for the salary file" lines (payroll bank, a generic
tenant word); `wpr-recruiting.ts` visible text (the Emiratisation note
is the company's own setting; the target itself is DB6's item); the
internal-jobs and job-board modules (no bank wording in code or seeds).

## Left open (outside DB3's list)

- `talentx/succession/seed.ts` still has bank wording ("Two branches",
  "branch manager", "head of corporate"). It is not in DB3's rows; it
  needs an owner.
- `talentx/devplan/skills.ts` has a skill "credit" label (`sk-credit`).
  Not changed; the skill catalogue is not in DB3's rows.
- The skill `writing-quality:claim-boundary-checker` named in BROKER.md
  is not in this session's skill list, so it was not loaded. The words
  were checked by unit tests instead (no bank word, no Arabic script, no
  "approved" in any broker hiring table). The full app unit run includes
  the existing words tests.
- Phone project of the golden shard was not run (see checks).

## Checks (real exit codes, after merging claude/broker-main 94e42d536)

- `pnpm -r typecheck`: EXIT 1. Errors only in `apps/web/src/broker-clients/`
  (detail.ts, model.ts) and `apps/web/src/broker-medical-claims/`
  (MedicalDetail.tsx, MedicalList.tsx, source.ts, words.ts). Known, owned
  by X1, per the controller's note. Nothing else.
- `pnpm lines`: EXIT 0 (on the merged base).
- `packages/demo-data` full vitest: EXIT 0, 85 files, 882 tests. Includes
  `broker-hiring.test.ts` (6 tests).
- `apps/web` full unit run (`vitest run tests/unit`): EXIT 1, 208 files
  failed. Almost all come from one error at kernel start-up:
  `view "broker" is registered by both broker-compliance and broker-shell`.
  Not caused by DB3: on a clean checkout of claude/broker-main the same six
  DB3-area files (hiring, recruiting, talentx-devplan-access, -security,
  -state, boundaries) fail with the same 31 tests as on this branch. DB3's
  own app tests (`hiring-broker-words.test.ts`, ats-cv, ats-rank) pass.
  Please note this collision is NOT in the controller's known list.
- Golden shard, no `GOLDEN_WRITE`: EXIT 1 (`hr` and `gm` both fail). The
  app page shows "This page could not open" on load. That fits the same
  start-up collision, but I did not confirm it with a clean-main golden run
  (about 20 minutes), so treat it as likely, not proven.
- `apps/web/e2e/golden` vs claude/broker-main: byte-identical (empty diff).
- Port note: port 4190 cannot be used for e2e from Node (blocked by the Fetch
  standard); I used 4291.

## Decisions

- The bank stays the fallback at every call site. No bank string was
  edited in place; the broker text sits beside it and is picked by the
  active workforce.
- Content keys are prefixed `hiring.`, and each id is unique across the
  area (the registry throws on a repeat).
- The broker's CVs and skills use the same candidate names as the bank.
  The candidates are the same people in the seeded pipeline, only with
  a broker's job.
- The Arabic sample keeps its id (`sample-arabic`) because the id is
  internal and changing it would touch the bank's table; only the words
  and text change for the broker.
