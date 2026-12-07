STATUS: DONE (row DB5 complete; two related files outside the row are flagged below, and the mailmerge Arabic stays parked)

# DB5: policies, letters and messages (broker words)

Branch: claude/broker-db5. Merged: origin/claude/broker-main, F0a, F0b,
and DB1 (content mechanism, ec8d09ca6). Bank output is unchanged: a
snapshot of every bank-visible output of the touched modules (safety
policies, incidents, policy library, e-sign documents, chat seed,
government letters, desk access list) is byte-identical before and after
the change. The golden shard passes with the golden files untouched.

## What changed (bank string -> broker version)

| File | Bank text (unchanged for the bank) | Broker text |
|---|---|---|
| wpe-safety.ts (policy name) | "Customer data protection policy" | "Client data protection policy" |
| wpe-safety.ts (policy summary) | "How customer information is kept, shared and deleted." | "How client information is kept, shared and deleted." |
| wpe-safety.ts (Code of conduct summary) | "How staff deal with customers, gifts, ..." | "... with clients, gifts, ..." |
| wpe-safety.ts (incident 003) | "A customer service officer slipped ... at the branch entrance" | "A client service officer slipped ... at the office entrance" (job word from aJob) |
| wpe-safety.ts (incident 003 action) | "First aid given at the branch." | "First aid given at the office." |
| wpe-safety.ts (incident 006) | "... on a counter chair." | "... on a desk chair." (content key safety.chair) |
| wpe-policies.ts (Conduct 2.1) | "Do not share customer or colleague information..." | "Do not share client or colleague information..." |
| wpe-esign.ts (confidentiality form) | "will keep customer and company information private" | "will keep client and company information private" |
| wpe-messages.ts (announcement) | "Branch teams: on the National Day eve the branches close at 13:00. The roster has the cover shifts." | "Office teams: on the National Day eve the offices close at 13:00. The roster has the cover shifts." (content key messages.branchNote) |
| wpe-gov-letters.ts (letter gl-004 authority) | "Health insurance regulator" | "The regulator" (content key gov.authority) |
| desk-more.ts (access system) | "Customer records" | "Client records" (getter, read when shown) |
| apps/web mailmerge/fields.ts | field label "Branch" | "Office" (getter) |
| apps/web mailmerge/library.ts (Welcome letter) | "... with manager and branch." / "... our {{branch}} branch." | "... with manager and office." / "... our {{branch}} office." |

Added for the broker only (not in the bank's library):
- Policy "Conflicts of interest and insurer relationships" (id
  conflicts, owner Compliance officer, six sections: who it covers, what
  a conflict is, gifts and hospitality, insurer relationships, declaring
  an interest, raising a concern). Registered in broker-content/policies.ts
  through `content("policy.library.extra", [])`, so the bank's library is
  unchanged. It states company rules only: no certification and no law
  quoted.

Kept on purpose (not bank-specific, per D0a section 7 and 11.7): the
payroll bank, bank details form, IBAN and salary file words; staff loans
and advances; the "Demo Bank" lender named in papers.ts (not in this row).

## Mechanism used

- `content(key, shipped)` (DB1) for whole tables and single strings that a
  workforce replaces: broker-content/{safety,messages,gov,policies}.ts,
  one `registerContent("broker", ...)` per key, one import line each in
  broker-content/index.ts (append only).
- `term("client")`, `term("office")`, `Term(...)`, `aJob(...)` (DB1 terms
  and F0a labels) inside functions or getters, never at module load
  (tests/words-lazy passes).
- Policy seeds in wpe-safety.ts are now built by a function
  (`policySeeds()`), and the Conduct section of wpe-policies.ts is a getter,
  so the words are read when shown.
- The mailmerge English label and welcome text are getters (apps/web).

## Checks (real exit codes)

- `pnpm -r --if-present typecheck` : exit 0 (apps/web, packages/api, apps/mobile and demo-data all "Done").
- `packages/demo-data`: `npx tsc --noEmit` : exit 0.
- `packages/demo-data`: `npx vitest run` (all) : exit 0, 83 files, 871 tests passed (includes tests/words-lazy and tests/content-mechanism).
- `packages/demo-data/tests/broker-db5.test.ts` (new, 10 tests: bank keeps its words, broker has its own, the library adds the conflicts policy, e-sign, messages, letters, desk list) : pass.
- `apps/web`: `npx tsc --noEmit -p .` : exit 0.
- `apps/web`: `npx vitest run tests/unit/mailmerge-broker.test.ts` (new, 3 tests) plus desk-access, desk-ipleak, desk-kernel, mailmerge-engine, mailmerge-bulk : exit 0, 6 files, 69 tests passed.
- `pnpm lines` : exit 1, but NOT from DB5's files. Five lines are over 80 characters and were inherited with the F0a/F0b merge (not on claude/broker-main): packages/demo-data/tests/broker-data.test.ts lines 126, 127, 155, 161 and apps/web/src/tenant/workforce.ts line 15. Those belong to the F0a/F0b owners; I did not edit their files.
- Golden shard, `apps/web`: `E2E_PORT=4311 node scripts/e2e-shard.mjs golden -- --trace off`, run detached.
  - First full run: 1 passed (hr, 5.5 min), 1 failed (gm: "Test timeout of 600000ms exceeded" inside the page-settle helper, 10.0 min). This was a timeout, not a text mismatch.
  - gm alone (`--grep "unchanged: gm"`, timeout raised to 1500000 ms only for that run): passed, 321 s.
  - Second full run, unchanged command: `shard golden: passed {"passed":2} in 655s`. This is the result that counts.
  - `git diff origin/claude/broker-main -- apps/web/e2e/golden` : 0 lines.
- Port check: `ss` is not installed in this container, so the `ss -ltnp` check could not run. The shard script's own check found nothing listening on 4311 and started its own server.

Not run: browser specs for broker pages (DB5 adds no new screen or route, so there is no new broker spec; the broker screens already in the tree are other fixers' work).

## Left open

1. Outside this row, still bank text on broker letters (D0a section 7, owner needed): apps/web-free demo-data file wpf-signing.ts (BANKS() list naming "Marina Demo Bank" and similar; the access list "Core banking (read only)", "Branch cash system", "Payments desk"); papers.ts (the "Demo Bank" lender line). Both are in D0a section 7 but not in the DB5 row. Recommend the controller assigns them.
2. Arabic is parked by the owner. The mailmerge Arabic for the welcome letter and the branch field still says فرع (branch). The English is now "office". Needs a native review before the broker's Arabic is changed.
3. The wpe-gov-letters.ts authorities "Labour ministry", "Tax authority" and "Immigration authority" are kept as generic descriptions (not licensing authority names). Confirm with the owner that these are fine for the broker.
4. The Co-Authored-By trailer with the model name is left out of the commit message, because the system prompt forbids naming a model in commits. The Claude-Session trailer is kept.
5. No sub-agents were used: BROKER.md says "No sub-agents", and that file wins over the general preference to parallelise. The work was done in one session.
