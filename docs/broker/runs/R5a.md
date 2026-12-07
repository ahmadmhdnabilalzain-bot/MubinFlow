STATUS: DONE

# R5a test run report

- Pinned commit: 7c0ddf5f989323b1245f5f174706df1f6bc2a07f (origin/claude/broker-int)
- Branch: claude/broker-r5a
- Install: `pnpm install --frozen-lockfile` completed (658 packages, lockfile up to date)
- GOLDEN_WRITE: unset for all shards
- Source commits: each shard ran at the branch HEAD when it started: core 95de2a85, pay f20d081f, pay-extras c3592cfa. The only commits after the pinned commit are report-only commits under docs/broker/runs/.
- Shards (run one at a time): core, pay, pay-extras

## Results

| Shard | Exit | Passed | Failed | Skipped | Duration |
|---|---|---|---|---|---|
| core | 1 | 207 | 8 | 13 | 1009 s (16.8 min) |
| pay | 0 | 154 | 0 | 18 | 500 s |
| pay-extras | 0 | 18 | 0 | 0 | 61 s |

### pay-extras

No failures (desktop and phone). Shard log: `apps/web/e2e-progress/pay-extras.log`.

### pay

No failures (desktop and phone). Shard log: `apps/web/e2e-progress/pay.log`.

### core failures (desktop and phone)

All 8 failures are in `e2e/action-first.spec.ts`, each on both projects.

| Project | file:line (failing step) | Test | First error line |
|---|---|---|---|
| desktop | action-first.spec.ts:37 (test at :32) | palette actions › renew a visa: preview, confirm, undo | `expect(locator).toBeVisible() failed` / `element(s) not found` |
| desktop | action-first.spec.ts:55 (test at :51) | palette actions › cancel changes nothing | `locator.click: Test timeout of 30000ms exceeded.` |
| desktop | action-first.spec.ts:103 (test at :97) | spreadsheet mode › keyboard edit, fix chip, undo, discard | `locator.click: Test timeout of 30000ms exceeded.` |
| desktop | action-first.spec.ts:147 (test at :141) | spreadsheet mode › save an IBAN: toast, audit trail diff with who and when | `locator.click: Test timeout of 30000ms exceeded.` |
| phone | action-first.spec.ts:37 (test at :32) | palette actions › renew a visa: preview, confirm, undo | `expect(locator).toBeVisible() failed` / `element(s) not found` |
| phone | action-first.spec.ts:55 (test at :51) | palette actions › cancel changes nothing | `locator.click: Test timeout of 30000ms exceeded.` |
| phone | action-first.spec.ts:103 (test at :97) | spreadsheet mode › keyboard edit, fix chip, undo, discard | `locator.click: Test timeout of 30000ms exceeded.` |
| phone | action-first.spec.ts:147 (test at :141) | spreadsheet mode › save an IBAN: toast, audit trail diff with who and when | `locator.click: Test timeout of 30000ms exceeded.` |

Shard log: `apps/web/e2e-progress/core.log` (git-ignored). Shard record: `apps/web/e2e-progress/shards.jsonl`.
