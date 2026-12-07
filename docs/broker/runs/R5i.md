STATUS: DONE

# R5i run report

Pinned commit: 5d6661cbdc6eaa4cb7398251ef36ea47f27f0779

| Shard | Exit | Passed | Failed | Skipped | Duration |
|---|---|---|---|---|---|
| leak-bank-xtra | 0 (shard reported passed; raw exit code not captured) | 18 | 0 | 0 | 305s (5.1m) | project: desktop only (phone not in shard command) |
| leak-bank-finance | 0 (shard reported passed; raw exit code not captured) | 2 | 0 | 0 | 36s | project: desktop only (phone not in shard command) |
| nodead-clicks | timeout (shard limit 75 min; exit code not captured) | 482 | 0 | 0 (2506 did not run) | 4501s (75.0m) | INCOMPLETE COVERAGE: hit global timeout before finishing; project: desktop only |

## Notes
- Shards run one at a time with `GOLDEN_WRITE` unset, from `apps/web`: leak-bank-xtra, leak-bank-finance, nodead-clicks.
- Failures: none reported by any shard (0 failed across all three).
- Coverage gaps: every shard ran only `--project=desktop`; the phone project was not run by any shard. `nodead-clicks` did not finish: 2506 tests did not run before its 75-minute global timeout.
- Raw process exit codes were not captured for shards; results are from each shard's reported summary.
