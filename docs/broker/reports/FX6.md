STATUS: DONE

# FX6: finance and HR walk fixes (AW10 #5, #6, #11, #13, #14, #17)

Branch `claude/broker-fx6`, from `claude/broker-int` (82954173c; merged
again before the last checks, already up to date). Every change is gated
to the broker company; the bank's text and golden are unchanged.
Not touched: pay run, payslip, performance pages (BK3). #9 skipped: it
is a pay-run page.

## Findings

| # | What changed | How checked | Before, after |
|---|---|---|---|
| 5 | `#/sales/aging` reads the premium invoices for the broker (`broker-premiums/aged.ts`, `AgedPremiumPage.tsx`). A bridge names what 1310 holds: premium owed, less credit notes, plus commission and VAT on the statements, plus the old sales ledger's opening balance. Overdue 45,659.25 over 6 invoices and a link to Past due sit on the page. | `broker-fx6.test.ts`: aging total equals the premium book's outstanding (cash flow by line); bridge adds to ledger 1310; e2e page check | Aging 32,375.00 (two non-insurance companies) -> 115,810.93 over 16 clients. Bridge: 115,810.93 - 45,956.59 + 12,919.60 + 32,375.00 = 115,148.94 (1310) |
| 6 | Insurer overview, insurer page, "Why this figure" and statement of account: "Remitted before October: Demo history, not in these books", plus a new figure "Remitted in these books" (released remittances only). No wording says commission is kept (areas keyword removed). | Unit: after prepare and release, ledger 2010 debit and 1010 credit equal the page's in-books figure; e2e text | "Remitted" ~1,854,259.52 (all history, unlabelled) -> labelled Demo history, in these books 0.00 until released; still to remit 118,146.19 unchanged |
| 11 | "Commission on the statements" (was "received this month"), column "On the statement", meta "Commission received in cash: 0 of 6". Account 4010 reads "Commission and fee income" for the broker only. | Unit (broker and bank names); e2e | 12,315.18 unchanged; 4010 "Sales" -> "Commission and fee income" |
| 13 | Labelled, not hidden (existing tenant tests expect the module on for the broker): "Outside agents (Demo)" in menu and titles, a line "separate from the insurer statements", brokers carry "(Demo)". | Unit and e2e; bank still "Agent commission" | "Gulf Shield Brokers" -> "Gulf Shield Brokers (Demo)" |
| 14 | Vikram Menon is "Sales team manager" everywhere; Noura Al Kaabi and Rashid Al Dhanhani are "Office manager" (the sign-in and menu title) on people and leave pages. Producer performance opens for the principal broker and Vikram only (`exceptGrants` on the area, `maySeePerformance` checks the grant; two one-line edits in the performance module's `areas.ts` and `access.ts`, for BK3 to merge). | Unit: job labels, seat access; e2e on people, leave, performance | Noura and Rashid opened performance -> refused |
| 17 | `Tap44` wrapper (`display: contents`, broker only): links and buttons 44 px at 390 px on aging, insurer pages, trial balance, journals, commission overview, VAT, insights. | e2e measures every link and button at 390 px, no sideways scroll; screenshots | Trial rows 23 px, journals 26 px, insights figures 31 to 39 px wide -> all at least 44 px |

Pinned figures unchanged: overdue 45,659.25 over 6; on statements
12,315.18; expected 12,304.38; splits 11,611.38; VAT 620.22.

Not fixed (not mine): three producer links on `#/broker-performance`
are 23 px at 390 px (performance page, BK3).

## Assertions changed (a word or figure was wrong)
1. `tests/unit/broker-phone-labels.test.tsx`: "Received" is now "On the statement".
2. `e2e/broker-commission.spec.ts`: "Commission received this month" is now "Commission on the statements".
3. `e2e/broker-paycom.spec.ts`: the loop that read performance as "Noura" now reads as "Vikram" (Noura is the Office manager); the sign-in now passes the start screen with `pastStart` (it timed out there before).

## Checks
| Check | Result |
|---|---|
| `pnpm lines` | pass |
| `pnpm -r typecheck` | pass |
| Unit set plus `broker-fx6.test.ts` | pass: 107 files, 1,518 tests (1 skipped), after merging the newest `claude/broker-int` |
| `broker-fx6.spec.ts` (13 tests, in the broker shard) | pass |
| broker shard | 329 passed, 6 failed, all in `broker-fx1.spec.ts` (3 tests on desktop and phone). The same 3 fail on unchanged `claude/broker-int` |
| ledger shard | 53 passed; the 12 failures were `broker-paycom.spec.ts` before the start-screen fix; re-run alone after the fix: 14 passed |
| payables shard | pass (32 passed, 10 skipped) |
| golden shard | pass (2 passed) |

Screenshots: `docs/broker/look/fx6/` (1440x900 and 390x844).

After the last merge of `claude/broker-int` (one conflict in
`broker-paycom.spec.ts`, resolved by keeping theirs and reapplying the
Yousef and Vikram loop) I re-ran `broker-fx6`, `broker-paycom` and
`broker-commission` on a fresh broker build: 60 passed. The ledger,
payables and golden shards ran on the build before that merge.
