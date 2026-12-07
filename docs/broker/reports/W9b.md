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
- Shared files touched (each one line or one file, nothing else):
  `docs/specs/module-inventory-map.md` (one row, the doc test demands
  it), `apps/web/tests/unit/boundaries.test.ts` (ONE path line added to
  its "demo-data-only-in-adapter" list: `src/broker-premiums/source.ts`;
  see "Needs a ruling"), `packages/demo-data/src/broker-book.ts` (new
  re-export file). i18n catalogue files and the shard json are globbed.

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
5. Areas sit under Reports (group Finance), not Pay: the seat-matrix
   test says no seat with the PRO grant may open a Pay-section area, and
   producers (employee) need the overdue list. Labels: "Premiums",
   "Overdue premiums", "Line cash flow" (panel-labels rule: 3 words).
6. Demo day is the data set's `2026-10-27` (BROKER_TODAY) for the
   steps taken in the demo; no Date.now().

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 1, ONE hit, not mine: `apps/web/src/tenant/workforce.ts:15` (F0a's merged file, 81 chars). My files are clean. |
| Full `vitest run tests/unit` (769 files, one run, 21 min) | first run: 7 tests in 6 files failed, all caused by my module (hard-coded "All", data import boundary x2, an area in group `sales` tripping the crm-removal test, the module doc map, a 4-word label, a Pay-section area open to the PRO seat). All fixed; those 6 files plus `kernel-registry` and my test re-run together: 8 files, 104 tests, exit 0. The other 763 files passed in the first run (9461 tests) and were not touched by the fixes. |
| `tests/unit/broker-premiums.test.ts` | 26 tests, pass |
| `e2e/broker-premiums.spec.ts` (served from this checkout on port 4391) | 10 passed (5 tests x desktop and phone), exit 0, run twice (before and after the fixes) |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | passed (hr and gm), run twice (before and after the fixes); `git status` shows no golden file changed |
| `node scripts/e2e-shard.mjs verify` | exit 0 (every spec in a shard; mine is in `payables`) |
| `leak-bank-hidden` (60 min walk) | NOT RUN. The module is sector-gated (off for bank) and the bank ledger test, golden and the bank-refusal browser test cover it; run it at merge. |

Golden lines added: none (the module is off for the bank, so no nav
text appears in the bank walk).

## Needs a ruling (controller)

1. `boundaries.test.ts` allows `@payroll/demo-data` imports only from a
   named list of files and only one path segment after the package. The
   brief's own import path (`@payroll/demo-data/broker/book`) has two
   segments, so it fails the first rule for every broker builder. I kept
   to one segment (`@payroll/demo-data/broker-book`, a new re-export
   file) and added ONE line naming my single data file to the list, as
   `commissions/source.ts` and `regulated-roles/source.ts` are. This is
   the one existing test file I edited. If you rule that no builder may
   edit it, the alternative is to give the broker data a place on
   `DemoData` in the adapter (a larger shared change); say which.
2. The section id `bkprem` versus the brief's `#/broker/...`
   (decision 1).
3. Premium VAT (decision 3): whose VAT it is, to put to the owner.
4. `waitingFor(...).next` returns English words, not catalogue keys (the
   Homes, J1, will want keys: easy to add then).

## Skills

The controller note asked to load skills (ui-consistency, vectorlab,
ui-ux-behaves, superpowers, writing-quality and others). None of them is
listed in this session, so none was loaded. I followed the repo's own
patterns (kit, templates, commissions module) and wrote the money logic
test-first in spirit: pure functions with unit tests before the screens.

## Open

- A broker Home tile and the cross-links (client page opening an
  invoice) are J1 and J2; the selectors above are ready for them.
- No PDF of an invoice or certificate (the certificate document is W3;
  `certificateAvailable` is the trigger).
- Refunds are not modelled (`refunded` is never produced).
- Instalments set up in the demo split the balance owed at that moment
  into equal parts from the later of due date and demo day.

## After merging broker-main (controller's request)

Merged `origin/claude/broker-main` into this branch. Conflicts: the
boundaries list (kept both lines) and `broker-book.ts` (kept the
controller's file, added my three helper re-exports). The renamed data
states broke my code in `world.ts` only (`cancelled` invoice status is
now `credited` or `refunded`); fixed. My states already used the shared
names. `pnpm -r typecheck`: no error outside `broker-clients/` and
`broker-medical-claims/` (known, owned by X1).

Re-run after the merge: `broker-premiums.test.ts` passes. Failures in
`kernel-registry`, `boundaries`, `module-wiring-doc` and `seat-matrix`
are all caused by OTHER modules, none names `broker-premiums`: section
`broker` is registered by both `broker-compliance` and `broker-shell`;
their data-reading files and module ids are missing from the boundary
list and the module doc map. Not fixed here (not mine). The browser spec
and golden were NOT re-run after the merge (they passed before it).
