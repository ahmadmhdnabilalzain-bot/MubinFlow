STATUS: DONE

# R5k run report

Pinned commit: 5d6661cbd (verified)
GOLDEN_WRITE: unset
Shards (in order): blank-najma, blank-mirsal, blank-elnilein

## blank-najma
- Exit code: not captured (process launched with nohup; the shard's own summary reports 0 not passed)
- Counts: passed 77, failed 0, skipped 0
- Duration: 1429s (23.8m)
- Failures: none
- Projects seen in log: desktop (78 result lines). No mobile project lines appeared in this shard's output.

## blank-mirsal
- Exit code: not captured (nohup launch; the shard's own summary reports 0 not passed)
- Counts: passed 77, failed 0, skipped 0
- Duration: 1431s (23.8m)
- Failures: none
- Projects seen in log: desktop only

## blank-elnilein
- Exit code: not captured (nohup launch; the shard's own summary reports 0 not passed)
- Counts: passed 77, failed 0, skipped 0
- Duration: 1456s (24.3m)
- Failures: none
- Projects seen in log: desktop only

## Summary

| Shard | Exit code | Passed | Failed | Skipped | Duration | Projects in log |
|---|---|---|---|---|---|---|
| blank-najma | not captured (shard reports 0 not passed) | 77 | 0 | 0 | 1429s | desktop |
| blank-mirsal | not captured (shard reports 0 not passed) | 77 | 0 | 0 | 1431s | desktop |
| blank-elnilein | not captured (shard reports 0 not passed) | 77 | 0 | 0 | 1456s | desktop |

Notes:
- Exit codes were not captured because the shards were launched with nohup in the background; the shard summary line "N shard(s) run, 0 not passed" is the only pass/fail signal recorded.
- No mobile-project results appear in any shard log; only the desktop project ran.
