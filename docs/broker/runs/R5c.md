STATUS: DONE

# R5c test run

Commit under test: 7c0ddf5f989323b1245f5f174706df1f6bc2a07f (branch claude/broker-int)
Branch: claude/broker-r5c. Run with GOLDEN_WRITE unset. Shards run one at a time.

| Shard | Exit | Passed | Failed | Skipped | Duration | Notes |
|---|---|---|---|---|---|---|
| requests | 0 | 111 | 0 | 21 | 401s (6.7m) | No failures. Log: apps/web/e2e-progress/requests.log |
| time | 1 | 168 | 4 | 24 | 709s (11.8m) | 4 failures, all desktop, all in e2e/devices.spec.ts. Phone: 0 failures. Log: apps/web/e2e-progress/time.log |
| reports | 0 | 100 | 0 | 4 | 550s (9.2m) | No failures. Log: apps/web/e2e-progress/reports.log |
| setup | 0 | 34 | 0 | 0 | 210s (3.5m) | No failures. Log: apps/web/e2e-progress/setup.log |

Totals: 413 passed, 4 failed, 49 skipped.

## Failures (time shard)

All four are desktop. Each first error line is the same:
`browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`

1. e2e/devices.spec.ts:79 — the checks flag a broken page and pass the sound parts
2. e2e/devices.spec.ts:104 — a bar with the safe-area padding passes
3. e2e/devices.spec.ts:109 — a right-to-left page cut off on the left is flagged
4. e2e/devices.spec.ts:115 — the phone walk measures Home and the palette

Not diagnosed or fixed, per the brief.
