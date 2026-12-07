STATUS: DONE

# R5m test run

Base commit: 5d6661cbdc6eaa4cb7398251ef36ea47f27f0779
GOLDEN_WRITE: unset
Shards run one at a time from apps/web via `node scripts/e2e-shard.mjs <name>`.

## Shard results

| Shard | Exit | Passed | Failed | Skipped | Duration |
|---|---|---|---|---|---|
| failopen-manager-desktop | 0 | 10 | 0 | 0 | 829s (13.8m) |
| failopen-employee-desktop | 0 | 6 | 0 | 0 | 503s (8.4m) |
| failopen-it-desktop | 0 | 7 | 0 | 0 | 638s (10.6m) |

Totals: 23 passed, 0 failed, 0 skipped.

Exit codes are taken from the runner's own summary line ("1 shard(s) run, 0 not passed"); the wrapper process exit code itself was not captured separately.

### Failures
None.
