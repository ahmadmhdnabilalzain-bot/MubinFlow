STATUS: INCOMPLETE: failopen-manager-phone running

# R5n run report

Base commit: 5d6661cbd (`git rev-parse HEAD` verified)
Branch: claude/broker-r5n
Setup: `pnpm install --frozen-lockfile` OK. GOLDEN_WRITE unset. Shards run one at a time from apps/web.

## Shard results

| # | Shard | Exit code | Passed | Failed | Skipped | Duration | Result |
|---|-------|-----------|--------|--------|---------|----------|--------|
| 1 | blank-ratchet | not captured (nohup wrapper; runner reported "1 shard(s) run, 1 not passed") | 244 | 0 | 0 reported | 2401 s (40.0 min) | TIMEOUT: "Timed out waiting 2400s for the test suite to run"; "Timed out waiting 2400s for the teardown"; 10 tests did not run; 2 errors "not a part of any test" |
| 2 | failopen-employee-phone | 0 (shell reported job Done; runner: "0 not passed") | 6 | 0 | 0 reported | 403 s | PASS |

### Failures

- blank-ratchet: no test failures recorded. Not-run: 10 tests. Unattributed errors: 2 (log says "see above" but no matching error text appears in the log). Log: `apps/web/e2e-progress/blank-ratchet.log`.
- failopen-employee-phone: none.
