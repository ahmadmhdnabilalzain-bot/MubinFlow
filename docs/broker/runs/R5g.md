STATUS: DONE

# R5g test run report

Base commit: 7c0ddf5f9 (detached from origin/claude/broker-int). GOLDEN_WRITE unset.
Runner: `node scripts/e2e-shard.mjs <name>` from apps/web, one shard at a time, polled until exit.

## Summary

| Shard | Exit | Passed | Failed | Skipped | Duration | Failures |
|---|---|---|---|---|---|---|
| nodead-bell | 0 | 7 | 0 | 7 | 104 s | none |
| nodead-home | 0 | 7 | 0 | 7 | 88 s | none |
| nodead-dashboards | 0 | 8 | 0 | 8 | 149 s | none |
| blank-bank | 0 | 79 | 0 | 0 | 1458 s (24.3 min) | none |

Totals: 101 passed, 0 failed, 15 skipped.

## Notes

- nodead-bell, nodead-home and nodead-dashboards ran both projects (desktop and phone). The phone project was skipped in every test of those shards (7, 7 and 8 tests respectively); the desktop project passed in full.
- blank-bank was run with `--project=desktop` (set by the shard definition), so it has no phone results.
- No failures in any shard, so no file:line failure entries to report.
- Per instructions, nothing was diagnosed or fixed. No product code, tests or golden files were changed.
