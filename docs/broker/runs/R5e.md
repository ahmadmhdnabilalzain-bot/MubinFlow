STATUS: INCOMPLETE: payables shard running

# R5e test run

Pinned commit: 7c0ddf5f989323b1245f5f174706df1f6bc2a07f
Shards (sequential): ledger, payables, einvoice, crm, helpdesk, warnings, contracts, pos
GOLDEN_WRITE: unset

## Results

| Shard | Exit | Passed | Failed | Skipped | Duration | Failures |
|---|---|---|---|---|---|---|
| ledger | 0 | 49 | 0 | 5 | 175s | none |

### ledger skipped (all phone project)
- e2e/demo-books.spec.ts:32 — the books before and after sign-off: opening, ties, VAT, budget
- e2e/demo-books.spec.ts:155 — no finance page of the walk is blank, and IT is kept out
- e2e/demo-claims.spec.ts:21 — claims to the ledger: posted, waiting, declined, three accounts
- e2e/ledger-export.spec.ts:28 — export the posted journals, the summary layout ties too, Hide amounts stops the file
- e2e/tax-returns.spec.ts:126 — Hide amounts masks every figure
