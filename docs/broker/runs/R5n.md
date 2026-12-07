STATUS: INCOMPLETE: failopen-hr-phone running

# R5n run report

Base commit: 5d6661cbd (`git rev-parse HEAD` verified)
Branch: claude/broker-r5n
Setup: `pnpm install --frozen-lockfile` OK. GOLDEN_WRITE unset. Shards run one at a time from apps/web.

## Shard results

| # | Shard | Exit code | Passed | Failed | Skipped | Duration | Result |
|---|-------|-----------|--------|--------|---------|----------|--------|
| 1 | blank-ratchet | not captured (nohup wrapper; runner reported "1 shard(s) run, 1 not passed") | 244 | 0 | 0 reported | 2401 s (40.0 min) | TIMEOUT: "Timed out waiting 2400s for the test suite to run"; "Timed out waiting 2400s for the teardown"; 10 tests did not run; 2 errors "not a part of any test" |
| 2 | failopen-employee-phone | 0 (shell reported job Done; runner: "0 not passed") | 6 | 0 | 0 reported | 403 s | PASS |

| 3 | failopen-manager-phone | 0 (runner: "0 not passed") | 10 | 0 | 0 reported | 709 s | PASS |

| 4 | failopen-it-phone | 1 (runner: "1 not passed") | 6 | 1 | 0 reported | 589 s | FAIL |

### Failures

- blank-ratchet: no test failures recorded. Not-run: 10 tests. Unattributed errors: 2 (log says "see above" but no matching error text appears in the log). Log: `apps/web/e2e-progress/blank-ratchet.log`.
- failopen-employee-phone: none.
- failopen-manager-phone: none.
- failopen-it-phone: 1 failure. `apps/web/e2e/failopen.spec.ts:417:25` - "fail-open absent it 428x926 part 3 of 7" (`desktop`). First error line: `Error: expect(received).toEqual(expected) // deep equality` (expected `Array []`, received 3 entries, first: `it 428x926 #/people [covered] a._tableLink_1prdq_254 "Table and sheet view" under a._tab_39y82_56 "Inbox"`). Error context: `apps/web/test-results/failopen-fail-open-absent-it-428x926-part-3-of-7-desktop/error-context.md`.
