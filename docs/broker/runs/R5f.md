STATUS: INCOMPLETE: scenarios shard running

R5f test run against 7c0ddf5f9. Shards pending.

## Shard results

### security-platform
- exit code: 0
- counts: passed 28, failed 0, skipped 2
- duration: 145s
- failures: none

### devices
- exit code: 1
- counts: passed 0, failed 4, skipped 0
- duration: 3s
- failures:
```
4 [desktop] › e2e/devices.spec.ts:115:1 › the phone walk measures Home and the palette
first error:     Error: browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh
```

