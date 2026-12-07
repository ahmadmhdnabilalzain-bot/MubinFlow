STATUS: INCOMPLETE: setup shard running

# R5c test run

Commit: 7c0ddf5f989323b1245f5f174706df1f6bc2a07f

| Shard | Exit | Passed | Failed | Skipped | Duration | Notes |
|---|---|---|---|---|---|---|
| requests | 0 | 111 | 0 | 21 | 401s (6.7m) | no failures; log apps/web/e2e-progress/requests.log |
| time | 1 | 168 | 4 | 24 | 709s (11.8m) | 4 failures, all desktop: e2e/devices.spec.ts:79, :104, :109, :115 — `browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh` (WebKit not installed). Phone: 0 failures. Log apps/web/e2e-progress/time.log |
| reports | 0 | 100 | 0 | 4 | 550s (9.2m) | no failures. Log apps/web/e2e-progress/reports.log |
| setup | pending | | | | | |
