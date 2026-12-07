STATUS: DONE

# SL1: one person per sales slot (broker edition)

Branch `claude/broker-sl1`, built from `claude/broker-int` (82954173).
The bank (Zarqan) is unchanged; the golden shard passes unchanged.

## The rule

`apps/web/src/broker-book/staff.ts` (`SLOT_EMP`) is the one table. Every
other place reads it; the duplicate maps are deleted.

## Final slot table

| Slot | Roster person | Employee |
|---|---|---|
| PB-01 | Principal broker | emp-001 |
| SM-01 | Vikram Menon | emp-016 |
| PR-01 | Rakib Uddin | emp-018 |
| PR-02 | Daniel Whitfield | emp-014 |
| PR-03 | Nadia Siddiqui | emp-007 |
| AH-01 | Jerome Castillo | emp-017 |
| AH-02 | Aisha Al Muhairi | emp-019 |
| BO-01 / BO-02 | back office | emp-026 / emp-027 |

Amounts are untouched: PR-01 2,363.64, PR-02 1,830.50, PR-03 1,611.59,
AH-01 814.00, AH-02 927.71, total AED 7,547.44; commission received
12,315.18; splits 11,611.38; overdue AED 45,659.25 across 6 invoices.

## Files changed

- `src/broker-paycom/model.ts`: `SLOT_PERSON` is now a function over
  `SLOT_EMP` (was a map of five other people).
- `src/broker-compliance/format.ts`: the copy `SLOT_PERSON` is deleted;
  `byName` reads `SLOT_EMP`.
- `src/broker-links/text.ts`: `SLOT_ROSTER` deleted; the roster number is
  derived from `SLOT_EMP`.
- `src/broker-campaigns/people.ts`: `SLOT_OWNER` deleted (it mapped slots
  to stand-in seats); owner and handler words come from `SLOT_EMP`.
- Tests: `tests/unit/broker-bk2.test.ts`, `broker-links.test.ts`,
  `crm-broker-seed.test.ts`; `e2e/broker-paycom.spec.ts`.

## Assertions changed (each a corrected requirement, not a weakened test)

1. `broker-bk2`: a pay line's person was compared with the old
   `SLOT_PERSON` map. It now must equal `SLOT_EMP[slot]` and the own-book
   salesperson of that slot (stronger: pay person = owning person).
2. `broker-links`: "each slot's person is the one the desk lists" compared
   two maps; it now checks `staffName(slot)` is the roster name of
   `SLOT_EMP[slot]`.
3. `crm-broker-seed`: "compliance table equals the desk's" compared two
   maps; it now checks `byName` resolves every slot through `SLOT_EMP`.
4. `e2e/broker-paycom.spec.ts`: the PR-01 person was Saeed Al Ketbi
   (emp-008); it is Rakib Uddin (emp-018), on the pay-run card, the
   payslip page (`/people/emp-018/payslip`, AED 2,363.64) and the producer
   performance page. Also its sign-in helper now passes the start screen
   with `pastStart` (all 12 of its tests failed at sign-in on the base).
   No payslip-net assertion in the unit suite named the old people.

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| vitest (the listed groups) | 145 files, 1938 passed, 1 skipped, exit 0 |
| e2e `ledger` | 65 passed, exit 0 |
| e2e `golden` | 2 passed, exit 0 (alone; run beside other shards it timed out) |
| e2e `verify` | no spec "in no shard" |
| e2e `broker` | 303 passed, 6 failed, exit 1 (below) |
| merge `origin/claude/broker-int` | already up to date |

The 6 broker failures are `broker-fx1.spec.ts` lines 64, 96 and 197, on
desktop and phone. The same three fail on an untouched checkout of
`claude/broker-int` (desktop run), so they pre-date this change; I did not
touch that spec. Shards must not run at the same time: they share `dist/`.
