STATUS: DONE

# OB2: the own-book rule where it was still missing (broker edition)

Branch `claude/broker-ob2` from `claude/broker-int` (merged again before the last checks). Pushed only to `claude/broker-ob2`; no pull request, no deploy, no sub-agents. The bank is unchanged (golden passes, byte-identical, no GOLDEN_WRITE).

## What changed (one rule, applied where the data is read)

`viewOf(data, state)` / `useBook()` from OB1 are still the only rule. No second permission system.

| AW13 finding | Where it is read now |
|---|---|
| #1 tasks, Messages "Tasks" | `broker-renewals/work.ts` keeps renewal tasks and bell rows of the seat's clients; documents-expiring row uses the book |
| #2 premiums, past due, cash flow, invoice | `broker-premiums/hooks.ts` `useBooks()` is cut by `scope.ts` `booksIn`; `InvoicePage` refuses another book |
| #3 group medical, fleets | list cut by the book; company or fleet by address refused (`fleetClientId` for a household head) |
| #4 documents expiring | `broker-expiry`: by the client's book, not a fixed slot; the page names the person who holds the client |
| #5 client app access | `BrokerAccess` lists the seat's household heads |
| #6 sales overview | `crm/Overview.tsx` counts renewals on the seat's book |
| #7 online quotes | `broker-funnel/mine.ts` `inBook`: by the lead's owner or the client; unassigned = manager only |
| #8 bell | renewal notices, notice counts and group medical changes read the seat's book |
| #12 one refusal page | `broker-book/Refusal.tsx` `BookRefusal`: "This <thing> is in <name>'s book. Ask the sales team manager to reassign it." (unassigned: "not in your book yet"); used for claim (desk, motor, medical), quotation, invoice, group, fleet |
| #15 new-lead task | Home To-do (first row), All tasks and the bell, from the desk's "New lead: <name>" task |
| #16 lead figures | Home "Lead intake" adds the new and working leads; a sale no longer turns a lead "Converted" |
| #19 titles | `staff.ts` `titleOf`: Aisha reads "Account handler" on the card, the Assign list and sign-in; each person once under "More sign-in options" (a leaver already on the team is not listed twice); footer "Demo: one set of data; each seat sees what its role allows." |

`visibleBook` (assistant) was not touched: FX3 changes it, and `viewOf` is ready for it. Finance seats and the principal broker keep the whole book; the pinned figure holds (overdue AED 45,659.25, 6 invoices, checked on Home as gm and the two finance seats).

## Counts, before → after (1440 px; before = origin/claude/broker-int, same walk)

| Page | Vikram | Jerome | Aisha |
|---|---|---|---|
| Home (renewals due in 30 days) | 9 → 9 | 8 → 8 | 7 → 7 |
| All tasks `#/home/tasks` (rows) | 4 → 4 | 31 → 20 | 31 → 15 |
| Premiums (invoices) | 127 → 127 | 127 → 71 | 127 → 56 |
| Past due (invoices) | 6 → 6 | 6 → 4 | 6 → 2 |
| Line cash flow, motor billed | AED 219,100.56 → AED 219,100.56 | AED 219,100.56 → AED 117,591.75 | AED 219,100.56 → AED 101,508.81 |
| Group medical (companies) | 6 → 6 | 6 → 4 | 6 → 2 |
| Fleets | 18 → 18 | 18 → 8 | 18 → 10 |
| Documents expiring `#/broker/expiry/list` | 107 → 107 | 24 → 64 | 24 → 43 |
| Client app access (client rows) | 25 → 25 | 25 → 11 | 25 → 14 |
| Sales overview, Renewals due | 31 → 31 | 31 → 17 | 31 → 14 |
| Online quotes | - → - | - → - | - → - |

Home row is each seat's headline renewal figure (Vikram's is "9 renewals at risk"). Online quotes was empty in the plain walk; the buyer walk is in the spec "an online buyer" (manager only while unassigned, then only the assigned handler; task on Home, All tasks and bell; Lead intake 9 to 10). Sums check out: documents 64 + 43 = 107; premiums 71 + 56 = 127; past due 4 + 2 = 6; group medical 4 + 2 = 6; fleets 8 + 10 = 18; overview 17 + 14 = 31; motor cash 117,591.75 + 101,508.81 = 219,100.56. Pictures (Jerome, Aisha, Vikram, 1440x900 and 390x844) and both count files: `docs/broker/look/ob2/`. No sideways scroll, no page errors on any page.

## Tests

New: `tests/unit/broker-ob2-book.test.ts` (30 tests: subset, no other-book client, counts add up, finance unchanged, refusal wording, titles, Lead intake) and `e2e/broker-ob2.spec.ts` (in the `broker` shard; `node scripts/e2e-shard.mjs verify` clean).

Assertions I changed, because a salesperson used to see other books or the wording changed (the owner's rule), nothing skipped or deleted:
- `broker-bk1-expiry.test.ts`: "mine" on a seat that sees all is every document (was the fixed slot PR-01).
- `broker-funnel-staff.test.ts`: the lead keeps its state after a sale (was "converted").
- `broker-renewals-work.test.ts`: the producer seat's renewal work is read through a real salesperson seat.
- `crm-removal.test.ts`: manifest entries (with reasons) for 3 files that name the desk.
- `e2e/broker-fx1.spec.ts` (3 tests): an unassigned online buyer is the manager's, so they sign in as the manager.
- `e2e/broker-start.spec.ts`: new footer wording; Aisha's card is "Account handler", no "Salesperson".

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| unit set (broker, crm, home, module, kernel, boundaries, arabic-audit, ui-conformance, crm-removal, plus mine) | 1625 tests, all pass after the crm-removal entry (the one failure was that manifest, fixed and rerun: 9/9) |
| e2e broker (4482) | 335 passed, 1 skipped (rerun with a 60 min limit; the first run hit the 15 min limit and its 5 real failures were the fx1/start specs above) |
| e2e payables (4497) | 32 passed, 10 skipped |
| e2e golden (4481) | 2 passed |
| e2e core (4483) | 215 passed, 13 skipped |
| e2e people (4499) | 496 passed, 58 skipped (rerun with a 90 min limit; the first run hit its 25 min limit with phone-only timeouts on bank specs) |
| after the last merge of `claude/broker-int` (conflicts resolved in 6 files, kept both sides) | unit set 122 files, 1732 tests pass; e2e broker 423 passed, 1 skipped, 4 failed: `broker-assist.spec.ts` "Faisal Barakat: hospitals in Sharjah, then Children" (customer app network page, FX4), which fails the same way on the untouched `claude/broker-int` (checked on a clean worktree), so it is not from OB2; e2e golden 2 passed |

Note for the record: an earlier commit on this branch (`bd846f16`) carried merge conflict markers by my mistake; `025562d3` resolved them and every file now builds, type-checks and passes the checks above. Not re-run after the last merge: payables, people and core (they passed before it; the merge only brought other sessions' changes).
