STATUS: DONE

Summary (all three shards ran; GOLDEN_WRITE unset; sequential, one worker each).

| Shard | Exit code | Passed | Failed | Skipped | Duration | Failures |
|---|---|---|---|---|---|---|
| leak-najma | not captured (log: `0 not passed`) | 10 | 0 | 0 | 994 s | none |
| leak-mirsal | not captured (log: `0 not passed`) | 10 | 0 | 0 | 969 s | none |
| leak-elnilein | not captured (log: `0 not passed`) | 10 | 0 | 0 | 1017 s | none |

Notes:
- Each shard ran only the `desktop` project (the shard script passes `--project=desktop`). No `mobile` project results exist for these shards, so the "both projects" check could not be made.
- The waiter did not capture the shell exit status of each shard process. The status shown is taken from the shard's own summary line.
- No product code, tests or golden files were changed.


# R5j test run

Base: 5d6661cbdc6eaa4cb7398251ef36ea47f27f0779
Shards: leak-najma, leak-mirsal, leak-elnilein (run sequentially, GOLDEN_WRITE unset)

## leak-najma
- Exit code: not captured by the waiter; shard log reports `1 shard(s) run, 0 not passed`
- Counts: passed 10, failed 0, skipped 0
- Duration: 994 s (16.6 min)
- Failures: none

## leak-mirsal
- Exit code: not captured by the waiter; shard log reports `1 shard(s) run, 0 not passed`
- Counts: passed 10, failed 0, skipped 0
- Duration: 969 s (16.1 min)
- Failures: none
