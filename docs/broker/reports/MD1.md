STATUS: DONE

# MD1: medical claim steps, one word per state, plurals

Branch `claude/broker-md1`, from `claude/broker-int` (merged again before
the final checks; a conflict in five files with the client-claim story
was resolved so both stories read through one list).

## What was built

1. **Medical claims can be moved.** `#/broker-medical-claims/<id>` now has
   "What happens next" (`Steps.tsx`): who acts now, our steps (mark as
   received, send to the administrator, send the information on, close the
   claim) and, as its own section, **"Record the administrator's answer"**
   (reviewing, accepted, declined, needs more information, paid or
   gave the pre-authorisation). States and moves follow BROKER-STATES:
   `submitted -> received -> sent-to-tpa -> tpa-reviewing -> accepted |
   declined | more-information-needed -> paid (claims) | authorised
   (pre-approvals) -> closed`. "More information needed" keeps the history
   and says the handler acts now; "send the information on" goes back to
   the administrator. Each press is one audited demo store action
   (`broker-medical-step`, `state.ts`, `slice.ts`, `audit.ts`) stamped with
   the demo clock (`BROKER_NOW` plus the visit time, no Date). The answer
   is stored with `by: "tpa"`, so the history shows "Administrator".
   The store is the ONE source of a medical claim's status: the medical
   list and page, the claims desk (`rows.ts`, `useDesk.ts`), Client 360
   (`broker-clients/Detail.tsx`) and the client app (`useClientView.ts`)
   all read the data set's claim through `withSteps` / `claimsWithSteps`.
   A double press from a stale state is ignored by the reducer.
2. **Pre-authorisations** show "Authorised amount" (not "Paid") and a
   matching explanation line.
3. **One word per state.** New `broker-claim-words/index.ts`: `STAFF_WORD`
   and `CLIENT_WORD`. Motor `STATE_WORD`, medical `STATUS_WORD`, the desk
   `state.*`, Client 360 `st.*`, cash reimbursement `rb.state.*` and the
   client app `CLAIM_STATUS.word` all read them. CLM-2026-0019 now reads
   "Received" on the list, the page and the desk, and "With your handler"
   for the client. The cash reimbursement page keeps the claim's own word
   until work starts there (it said "Documents needed" for a received
   claim).
4. **Plurals and the repeated sentence.** "1 item is not in hand" (desk
   send), "1 year (... model)" (total loss), "In 1 day" / "Ended 1 day
   ago" (group medical deadlines), "(1 day)" (compliance documents).
   The total loss page said "Each amount is rounded half up to the
   nearest fils." twice (the words and the engine's note): now once.

## Decisions

- Existing tests pin "Pre-authorisation given" (medical) and "Packet
  sent" (reimbursement), so those are the one staff word for
  `authorised` and `packet-sent`; no existing test was touched.
- Staff wording says "administrator" (not "TPA") on the desk and
  Client 360, as the medical pages do.
- When paid or authorised is recorded the settled amount is the claimed
  amount (demo, simulated); nothing else invents a figure.
- `broker-portal/kernel.expect.ts` lacked `brokerPortalClaims` (added by
  the merged client-claim story), which made kernel-registry fail on
  `broker-int`; the key is added to that expectation.

## Tests added

- `tests/unit/broker-medical-steps.test.ts` (moves, actors, reducer,
  history and time per step, one source on the rows, audit lines, one
  staff and client word everywhere, no "approved", plurals).
- `e2e/broker-medical-steps.spec.ts` (desktop and phone: received to
  closed with more information in the middle, the desk reads the same
  status, "Authorised amount", bank refused).

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` | exit 0 |
| Unit: all `broker-*`, home-broker, tenant-broker, kernel-registry, module-state, arabic-audit, boundaries, module-boundary, route-boundary | 680 tests, 0 failed (after the registry key fix) |
| Specs `broker-medical-claims*`, `broker-medical-steps`, `broker-claimdesk*` against my server (port 4515) | 69 passed, 3 skipped, 0 failed |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | first run 138 passed, 1 failed (`broker-sector-gate` sales commission, desktop); the spec passes alone (18/18) and the shard rerun passed: 139 passed, 1 skipped, exit 0. Looks like a flake, not caused by this change |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | 2 passed, exit 0; golden files untouched |

## Left open

- Plural lines in `broker-insights` ("{n} claims", "{n} policies") were not
  changed (counts there are large; a count of 1 would read "1 claims").
- The desk's own "Send" still writes only the desk's dispatch; CD1 is
  making it write the claim status, and should write
  `broker-medical-step` so the one store stays the source.

## After the last merge

`claude/broker-int` moved again (26 commits) after the shards ran. It was
merged cleanly (no conflicts) and re-checked: typecheck exit 0, lines exit
0, unit batch 727 passed (46 files), the three spec groups 69 passed. The
broker and golden shards were not re-run on that final merge.
