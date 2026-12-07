STATUS: INCOMPLETE: people-core shard running

# R5b test run

Commit under test: 7c0ddf5f9. GOLDEN_WRITE unset. Shards run one at a time.

## people

- Exit: failed (shard reported `failed`; process exit code not captured)
- Counts: 485 passed, 9 failed, 58 skipped
- Duration: 1391s (23.2m)
- Log: apps/web/e2e-progress/people.log

### Failures (desktop and phone)

| Location | Test | First error |
|---|---|---|
| apps/web/e2e/broker-clients.spec.ts:35:53 | gm opens the client list and a profile (desktop, phone) | Locator getByText('Premium overdue') not found (5s) |
| apps/web/e2e/broker-clients.spec.ts:35:53 | manager opens the client list and a profile (desktop, phone) | Locator getByText('Premium overdue') not found (5s) |
| apps/web/e2e/broker-clients.spec.ts:35:53 | employee opens the client list and a profile (desktop, phone) | Locator getByText('Premium overdue') not found (5s) |
| apps/web/e2e/broker-clients.spec.ts:35:53 | hr opens the client list and a profile (desktop, phone) | Locator getByText('Premium overdue') not found (5s) |
| apps/web/e2e/broker-clients.spec.ts:81:53 | Hide amounts masks the overdue figure (desktop) | Locator getByText(/2,058\.00/).first() not found (5s) |

Phone run of "Hide amounts masks the overdue figure" was skipped, not failed.

## people-core

- Exit: passed (shard reported `passed`; process exit code not captured)
- Counts: 6 passed, 0 failed, 6 skipped (all 6 phone-project tests skipped)
- Duration: 34s (33.3s tests)
- Failures: none
- Log: apps/web/e2e-progress/people-core.log

