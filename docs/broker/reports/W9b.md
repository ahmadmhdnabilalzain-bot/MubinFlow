STATUS: DONE

# W9b: Premiums, payment links and accounts

Branch `claude/broker-w9b`, from `claude/broker-main` (`de01a90b`) with
`claude/broker-f0a` and `claude/broker-f0b` merged in (they were not yet
in broker-main and W9b needs the broker tenant and the broker data set).

## What I built

Module `broker-premiums` (`apps/web/src/broker-premiums/`), ON for the
broker sector only (`sectors: ["broker"]`), off for bank, insurer, sme.

Routes (section id `bkprem`, see decision 1):

| Route | What |
|---|---|
| `#/bkprem/premiums` | Every premium invoice per policy: total, owed, state; segments Overdue, Owed, Paid; search by invoice, client, policy |
| `#/bkprem/past-due` | The overdue list (also the selector below) |
| `#/bkprem/invoice/<id>` | One invoice: figures, Demo payment link (make, pay by card, wallet or instalments), instalment plan (data set's, or set up here: 2, 4 or 6), receipts |
| `#/bkprem/cash` | Cash flow by line of business (motor, medical): billed, collected, credit notes, outstanding, net. Broker records only. CSV and PDF through ReportPage |

Files: `world.ts` (pure books, selectors), `state.ts` (one slice
`bkPrem`: links, plans), `provider.ts` (the one payment-link interface
and its one Demo connector), `postings.ts` (journals and the hook),
`module.ts`, `areas.ts`, `audit.ts`, `kernel.expect.ts`, `View.tsx`,
`InvoicePage.tsx`, `Cash.tsx`, `hooks.ts`, `bkprem.module.css`,
`module.ui.tsx`; strings in `i18n/en/bkPrem.ts` and `i18n/ar/bkPrem.ts`.
Tests: `tests/unit/broker-premiums.test.ts` (26 tests),
`e2e/broker-premiums.spec.ts` (5 tests x desktop and phone), shard entry
`e2e/shards.d/broker-premiums.json` (shard `payables`).

## Owner features covered

- Premium invoices per policy, payments, instalment plans, past-due list.
- Payment links from a simulated provider behind ONE interface, labelled
  "Demo: payment links", "card, wallet or instalments"; a paid link
  creates a receipt (`RC-L-nnnn`) that lowers what is owed and posts.
- Policy events post broker journals through a broker posting hook:
  issue and renewal (invoice), endorse up (invoice), endorse down
  (credit, sides swapped), cancel (credit note for the unused days,
  pro rata, 5% VAT, engine `mulDiv`), every payment.
- Cash flow by line of business from broker records only.
- Selectors for the other builders (all pure, in `world.ts`):
  `pastDueOfClient(books, clientId)` (W1 banner),
  `pastDueOfPolicy(books, policyId)` and `books.pastDue` (W2 renewal
  list), `premiumStateOf` (shared state names from BROKER-STATES.md:
  invoiced, link-sent, paid, part-paid, overdue, credited; `refunded` is
  never produced, this demo gives credit notes only),
  `paidEnough` / `certificateAvailable(books, policyId)` (paid in full,
  or first instalment paid: makes the certificate available and enables
  "Send app invite", W15a), `waitingFor(books, seat)` (pending work for
  hr, employee, manager, gm), `cashByLine(books)` (W10).
  Read the books with `booksOf(buildBrokerBook(), state.bkPrem)` or the
  `useBooks()` hook.

## The bank is not touched (proof)

- The hook `brokerHook` returns `[]` unless `tenantConfig().sector
  .profile === "broker"`. Unit tests: the hook returns `[]` for zarqan
  (bank), najma (insurer), mirsal, elnilein (sme); the WHOLE bank ledger
  built through `sourcesOf` + `buildLedger` holds no journal id starting
  `broker:`; the module is `enabled()` false for all four and true for
  sahra; a broker tenant gets over 100 balanced journals, unique ids, and
  they reach its real ledger.
- Only accounts of the existing chart: 1010, 1310, 2010, 2310, 4010
  (asserted). The shared chart `ACCOUNTS`, `postingsOf`, `issueLines`,
  `METHODS`, `BooksPosting` and the sales module are not edited.
- No shared file edited except nothing: the module is new files only
  plus the two i18n catalogue files and one shard json (all globbed).

## Decisions

1. Section id is `bkprem`, so routes read `#/bkprem/...` and not
   `#/bkprem` -> the brief's `#/broker/premiums`. The UI registry
   throws if two modules register the same section, and W8 and W9a also
   named `#/broker/...`. A shared `broker` section needs one owner; the
   controller can add an alias in J1. Nothing here depends on the name.
2. Roles: this app's seats are hr, gm, manager, employee, it (no
   finance_officer or accountant seat). hr is the back office. The IT
   seat sees no money and is refused (`Outside`), as the brief asks.
3. VAT on a premium is the data set's 5% on the invoice; it posts to
   2310. Whether premium VAT belongs to the broker or the insurer is a
   question for the owner and an adviser; the product states the rate and
   makes no claim of compliance. The broker's own fee posts to 4010.
4. The broker keeps books mode B (cash 1010), as F0a's `modeOf` already
   does for broker.
5. Demo day is the data set's `2026-10-27` (BROKER_TODAY) for the
   steps taken in the demo; no Date.now().

## Checks (real exit codes)
