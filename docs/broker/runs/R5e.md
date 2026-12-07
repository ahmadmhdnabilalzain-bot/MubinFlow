STATUS: DONE

# R5e test run

Pinned commit: 7c0ddf5f989323b1245f5f174706df1f6bc2a07f
Shards (sequential): ledger, payables, einvoice, crm, helpdesk, warnings, contracts, pos
GOLDEN_WRITE: unset

## Results

Totals: 146 passed, 0 failed, 30 skipped, across 8 shards (all exit code 0).

| Shard | Exit | Passed | Failed | Skipped | Duration | Failures |
|---|---|---|---|---|---|---|
| ledger | 0 | 49 | 0 | 5 | 175s | none |
| payables | 0 | 32 | 0 | 10 | 230s | none |
| einvoice | 0 | 9 | 0 | 1 | 21s | none |
| crm | 0 | 22 | 0 | 2 | 55s | none |
| helpdesk | 0 | 3 | 0 | 1 | 12s | none |
| warnings | 0 | 7 | 0 | 7 | 33s | none |
| contracts | 0 | 14 | 0 | 0 | 50s | none |
| pos | 0 | 10 | 0 | 4 | 38s | none |

### ledger skipped (all phone project)
- e2e/demo-books.spec.ts:32 — the books before and after sign-off: opening, ties, VAT, budget
- e2e/demo-books.spec.ts:155 — no finance page of the walk is blank, and IT is kept out
- e2e/demo-claims.spec.ts:21 — claims to the ledger: posted, waiting, declined, three accounts
- e2e/ledger-export.spec.ts:28 — export the posted journals, the summary layout ties too, Hide amounts stops the file
- e2e/tax-returns.spec.ts:126 — Hide amounts masks every figure

### payables skipped (all phone project)
- e2e/assets.spec.ts:32 — fixed assets: add, run, sign off, dispose, report
- e2e/bank-channel.spec.ts:69 — Hide amounts masks the page; IT sees no pay; inbox stays at 4
- e2e/budgets.spec.ts:31 — a budget: prepared, signed off by the other person, then read against the ledger
- e2e/budgets.spec.ts:99 — Hide amounts: no figure on any Budgets page, in text or fields
- e2e/payables.spec.ts:35 — a supplier bill: entered, signed off, paid, confirmed by the bank
- e2e/red-flags.spec.ts:20 — red flags: no account, an unjustified absence, the cut-off text
- e2e/sales.spec.ts:29 — sales: customer, invoice, sign-off, receipt, journal, aging
- e2e/sales.spec.ts:93 — sales: every page reads; hide amounts leaves no figure
- e2e/stock-depth.spec.ts:22 — stock depth: a hold, a short transfer, counts and reports
- e2e/stock.spec.ts:25 — stock: an item in, out, low, journalled, valued and taken back

### einvoice skipped (phone project)
- e2e/einvoice-readiness.spec.ts:171 — Hide amounts stops the file and masks every figure

### crm skipped (phone project)
- e2e/crm-broker-issue.spec.ts:64 — Hide amounts masks the money on the page
- e2e/crm.spec.ts:45 — sales walk: lead, pipeline, quotation, sign-off, convert, renewals

### helpdesk skipped (phone project)
- e2e/helpdesk.spec.ts:43 — answer, move the clock, e-mail in, task, staff request

### warnings skipped (all phone project)
- e2e/demo-entities.spec.ts:69 — entities demo: seeded group and intercompany example
- e2e/demo-settlement.spec.ts:26 — HR opens the seeded settlement document with its lines
- e2e/demo-settlement.spec.ts:79 — the leaver's own page shows the same signed document
- e2e/demo-warnings.spec.ts:29 — demo warnings: two seeded cases, the sanction, the justified day
- e2e/er-sick-misconduct.spec.ts:26 — sick leave misconduct: raise, evidence, statement, finding, sign-off
- e2e/warnings.spec.ts:29 — warnings: rules, a suggestion, a case, the letter, the file
- e2e/warnings.spec.ts:120 — warnings: the employee's own case, statement, grievance, answer

### pos skipped (all phone project)
- e2e/no-dead-w1b.spec.ts:30 — pos: discounts-waiting says so when none wait, and does not sit dead
- e2e/no-dead-w1b.spec.ts:45 — intake: a scan from an unknown sender can be filed
- e2e/no-dead-w1b.spec.ts:58 — my requests: an air ticket row opens its facts, not itself
- e2e/pos.spec.ts:201 — pos: a manager signs off the cashier's discount (desktop)

## Notes
- Every shard was run with GOLDEN_WRITE unset, one at a time, from apps/web via `node scripts/e2e-shard.mjs <name>`.
- No test failed in any shard, on either project. Skips are reported as found; none were diagnosed or fixed.
- Pos's skip at pos.spec.ts:201 is labelled "(desktop)" in its title but ran as [phone] in the log; reported as the log shows it.
- Per-shard progress lines are in apps/web/e2e-progress/shards.jsonl (git-ignored).
