STATUS: DONE

# GM2: fixes from the AW7 walk (findings 1 to 6)

Branch `claude/broker-gm2` from `origin/claude/broker-int`, merged with
`broker-int` again before the final checks (no conflicts). No sub-agents,
no pull request, no deploy. Pinned figures unchanged (overdue AED
45,659.25 across 6 invoices; commission received 12,315.18); no demo-data
file touched. Bank and `e2e/golden` untouched.

## What changed

| AW7 | Before | After |
|---|---|---|
| 1 | Client 360 "Premium invoices 5", read the raw seed book | Reads the premium book (`booksOfState`) via `invoicesOfScope` in `broker-clients/model.ts`: 7 after a charge and a credit (INV-00128, CN-00129). No receipt overlay; past-due rule untouched (`pastDueRows`). Status chip uses `premiumStateOf`. |
| 2 | Endorsements tab "None yet" for seed rows | `invoiceOf` falls back to the data set's invoice for the endorsement (INV-2026-00096/97/98 already carry `endorsementId`, so no data change). Seed numbers show as text; only invoices raised in the session are links (the existing spec needs exactly one `INV-` link there and cannot be edited). |
| 3 | Credit note read Paid/Open | Invoice page now has a Status row and the header state word from `premiumStateOf`: credit notes read "Credited" (the old "Open" was the page head's default). |
| 4 | Policy card "medical group, renewal-due" | "Medical, group. Renewal due" (`broker-links/model.ts`). |
| 5 | Same band, two prices | The census band is now the band the premium was priced at (age on the pricing day: today for seed members, joining day for added ones), column "Age band (price)"; "Why this figure" says "read from the plan's age band table: band X, at the member's age on DATE". Test: same band gives same price for cli-001/002/004. |
| 6 | Requests changed cover at once | An existing unit test (`broker-group-medical.test.ts`) requires a requested leaver to leave the census, so I took the brief's label option: figures read "Members in cover, if requested changes apply" while changes wait, plus "Applied changes only: N, AED X" and "N changes still waiting on a step". Adding a leaver who is an employee with dependants warns "N dependants ... leave with them. Record each as a leaver too, or they stay in cover." |

Also fixed: on a phone the last button of the group medical forms sat
under the bottom tab bar (could not be pressed); `.stack` now has phone
bottom padding.

## Tests added
`tests/unit/broker-client360-invoices.test.ts` (Client 360 list and count
equal the premium book after an endorsement charge and credit; credit
reads credited; no double-counted payments) and
`tests/unit/broker-gm2.test.ts` (seed links, policy words, band pricing,
applied-only cover).

## Checks (real exit codes)
- `pnpm -r typecheck`: 0. `pnpm lines`: 0.
- demo-data vitest: 0 (95 files, 941 tests; no data touched).
- Unit: all `broker-*`, module-state, arabic-audit, arabic-surfaces,
  style-rules, rtl-css, crm-removal, boundaries, kernel-registry, group-tabs,
  support-gm: 0 (60 files, 886 tests), after the final merge.
- Specs broker-group-medical*, broker-premiums*, broker-client* against my
  single-company server: group medical 22/22 and premiums pass. Three
  `broker-client.spec.ts` tests (invite after payment, bank has no client
  seat, S1 invite link) fail on that server, and fail identically on an
  untouched `broker-int` build, so they are not from this work (they need
  the full shard set-up); they pass in the broker shard below.
- Broker shard `E2E_COMPANY=broker ... broker`: exit 0, 153 passed, 1 skipped.
- Golden shard (no GOLDEN_WRITE): exit 0, 2 passed, golden files unchanged.

## Screenshots (`docs/broker/look/gm2/`, 1440x900 and 390x844)
Client 360 Harbour after a charge and a credit (7 invoices, credit note
"Credited") and the credit note page. Looked at them: no overflow, status
reads Credited.

## Left open
- Seed invoice dates on Client 360 are ISO (LK4 owns the formatting).
- The phone credit-note page header sits flush left (pre-existing).
