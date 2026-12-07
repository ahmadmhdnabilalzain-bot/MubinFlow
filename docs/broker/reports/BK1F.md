STATUS: DONE

# BK1F: commission is earned and settled once

Branch `claude/broker-bk1f`, from `claude/broker-int` (merged again at
88c4a4710, the `<PrintPdf>` statement). Ruling applied: in this demo
insurers pay commission on their statements, so a remittance pays the
insurer the full net premium collected and keeps nothing back.

## What changed
- `postings.ts`: a released remittance is Dr 2010 / Cr 1010 for the
  collected amount. Nothing to 4010 or 2310. A negative amount (credit
  note) swaps sides and balances.
- `model.ts`: `net` and `kept` are gone. Remitted = history collected +
  released collected; still to remit = collected - remitted.
  `commission` and `vat` stay on a line, account and remittance as a
  reference only, never deducted.
- Pages and words (accounts, insurer, prepare, remittance, statement,
  "Why this figure", Demo payment file): "The premium is remitted in
  full. The insurer pays our commission on its statement." A reference
  column "Commission the insurer pays on its statement" (with 5% VAT,
  not deducted) links to `#/broker-commissions/statements`. The
  statement page and its PDF (`statementDoc`) lost the kept and net
  columns together. The payment file carries the full premium.

## Journals for one insurer (Najma Demo Insurance, REM-001, October)
| | Before | After |
|---|---|---|
| Dr 2010 premium payable | 21,150.80 | 21,150.80 |
| Cr 1010 bank | 19,156.70 | 21,150.80 |
| Cr 4010 commission kept | 1,899.14 | none |
| Cr 2310 VAT on it | 94.96 | none |

Before, 4010 and 2310 were booked a second time and the broker was
paid the commission twice (kept, and paid by the insurer).
The "before" figures are the old rule applied to the screenshot's
lines (commission and VAT total 1,994.10 on 21,150.80 collected).

## Test assertions changed (corrected requirement, not weakened)
`tests/unit/broker-bk1-remit.test.ts`
1. "every line is collected minus commission minus VAT": asserted the
   old netting. Now: a line has no `net`; commission and VAT are the
   reference figures from the insurer's rate.
2. "per insurer: to remit = collected - kept - remitted": now
   collected - remitted; no `kept` or `net` exist.
3. "released remittance moves remitted": waiting and remitted now use
   `collected`, not `net`; to remit = collected - remitted.
4. "uses the ledger's own accounts" (1010, 2010, 2310, 4010): now
   exactly Dr 2010 / Cr 1010, same amount, and the credit-note case.
5. Journal figure helper no longer builds `net`.
6. Payment file: asserted "874.00" (net). Now "1,000.00" in full and
   not "874.00".

`tests/unit/broker-bk1-cancel.test.ts`
7. "the insurer's account takes the commission back": asserted
   `kept` and to remit = collected - kept - remitted. Now the
   reference commission falls by the clawback and VAT, and to remit =
   collected - remitted.

`e2e/broker-bk1.spec.ts`
8. Asserted "Cr 4010, Commission income kept" in the journal. Now
   asserts Dr 2010, Cr 1010 and no 4010 text. The first test's title
   says "collected, remitted and to remit".

## Tests added (`tests/unit/broker-bk1f-once.test.ts`, 25 tests)
Run in six orders of (sign, receive the statement) and (prepare,
release the remittance). 14 of them fail on the old code.
- (a) 4010 and 2310 equal the statement commission and VAT once; the
  remittance journal touches neither; the ledger's 4010 and 2310 do not
  move on release.
- (b) 1010 on broker journals = client receipts + commission received
  (with VAT) - premium remitted.
- (c) Weaker than the brief, said plainly: 2010 is credited per invoice
  and debited per remittance, and the ledger has no per-insurer or
  per-month split. So the tests check (i) a fully paid single invoice's
  net equals the lines a remittance pays for it, and (ii) with every open
  month released each insurer owes 0 and the remittance journals move
  2010 and 1010 by exactly the premium collected.
- (d) Trial balance balances (and every journal) in all six orders.
- (e) With nothing released: overdue 45,659.25 over 6 invoices;
  commission received 12,315.18; expected 12,304.38; splits 11,611.38;
  VAT 620.22; no remittance journal until release.

## Checks (real exit codes)
| Check | Result |
|---|---|
| `pnpm lines` | 0 |
| `pnpm -r typecheck` | 0 |
| vitest set (broker-* ledger* module-boundary module-state kernel-registry boundaries arabic-audit arabic-surfaces style-rules crm-removal tenant-*) | 0: 96 files, 1334 passed, 1 skipped |
| `pdf-official`, `module-wiring-doc` | 0 |
| e2e `broker` (port 4482) | 0: 237 passed, 1 skipped |
| e2e `ledger` (port 4484) | 0 |
| e2e `golden` (port 4481) | 0; golden not written |

Run order: the full vitest set ran before the final merge. After it,
and after a last words-only edit (a repeated sentence on the overview),
I re-ran lines, typecheck, broker-*, arabic-audit, style-rules,
pdf-official and module-wiring-doc (all 0), not the full set or e2e.
The e2e shards ran on the code just before that edit.

## Screenshots (`docs/broker/look/bk1f/`)
`d-` is 1440x900, `p-` is 390x844: `insurers` (overview), `insurer`
(Najma account), `remittance-journal` (REM-001 released, Journal tab).

## What the presenter clicks
1. Sign in as George (back office). Insurance, Insurer accounts. Say:
   the premium is remitted in full, the insurer pays our commission.
2. Open Najma Demo Insurance, "Prepare a remittance", "Prepare
   remittance (back office prepares, the principal broker releases)".
3. Remittances tab, REM-001. The Release button is disabled for the
   back office, with its reason.
4. Switch seat to Yousef (principal broker), "Release (principal
   broker only)". Open the Journal tab: Dr 2010 / Cr 1010, the same
   amount, nothing to income or VAT.
5. Insurer statements (`#/broker-commissions/statements`): the
   commission is earned and received there, once.

## Left open
- Data persisted from an earlier build with `net` on a stored
  remittance is not migrated (demo state, not shipped).
- Arabic stays parked (English text repeated).
