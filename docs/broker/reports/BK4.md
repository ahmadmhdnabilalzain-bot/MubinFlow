STATUS: DONE

# BK4: the commission in the pay run, finished

Branch `claude/broker-bk4`. The brief says `claude/broker-int` "includes BK2
and BK3". At the start it did not include BK3 (`origin/claude/broker-bk3`
was not in it), so I merged `origin/claude/broker-bk3` first (read only;
nothing is pushed to it), then merged `origin/claude/broker-int` again
several times, the last time just before the final checks (it now carries
BK3 and SL1). No sub-agents, no pull request, no deploy. Only
`claude/broker-bk4` is pushed.

Once HR presses "Add to this pay run" (net 936,803.51 becomes 944,350.95,
+7,547.44), **every page that shows the October run now reads that run**.

## How it is built (one run, one place for each kind of reader)

The five people's lines are one fact (`state.brokerPayCom.added`). Every
reader that builds its figures from the package gets the same pure
overlay, which returns the SAME object while nothing is added:

| Reader | Overlay (all in `apps/web/src/broker-paycom/`) | Wired at |
|---|---|---|
| The run (Review, Fix, Sign, Pay, Payroll summary) | `run.ts` (BK2, BK3; now also the file, held and department workings) | `demo/useRunDetail.ts` |
| Headline (Home, Check, Sign-off, Pay, board tiles, cash) | `headline.ts` (BK3; now also held pay) | `demo/state.tsx` |
| Payslip, its workings, person page | `headline.ts` + `slip.ts` | same data wrapper |
| Departments cost (Home) | `headline.ts` | same data wrapper |
| Bank reconciliation: expected, statement, tie, matching | `recon.ts` | same data wrapper |
| Trend, Variance, year gross, dashboards, schedules | `reports.ts` | `reports/load.ts` |
| Owner brief, board pack | `more.ts` | `reports/more/load.ts` |
| Past runs list, October record | `runs.ts` | `pay/load.ts` |
| Element report, journal view, analysis builder, what-if | `extras.ts` | `demo/data/payroll-extras-load.ts` |
| Employer cost, cost budget and forecast bridge, inspection register | `views.ts` | the three `load.ts` files |
| Server check | `server.ts` | `payrun/ServerCheck.tsx` |

How the readers were found: I listed every reader of the run and of its
totals by reading the code (`useRunDetail`, `data.headline()`, every
`use*Source` hook that is built from the package) and then **crawled the
built app**: HR, after Add, 260 pages (the pay run steps, Home, People,
every report, the ledger, Pay), looking for the old October figures
936,803.51, 941,803.51 and 911,403.51 and for an error page. First crawl:
Review (server check), What-if, Elements, Employer cost, Analysis,
Inspection, Journal, Forecast, Owner brief all still showed the old
figures; those are the overlays above. Last crawl: no page error, and the
only old figure left is the server check on Review (below, on purpose).

## 1. One run on every page (figures before and after Add)

| Page | Before | After |
|---|---|---|
| Home, Review, Check, Sign-off, Pay: net | 936,803.51 | 944,350.95 |
| Same: gross | 941,803.51 | 949,350.95 |
| Salary file (Check, Sign-off, Pay) | 911,403.51 | 918,950.95 |
| Sign-off: "less than September" (Sept net 956,500.00) | 19,696.49 | 12,149.05 |
| Reconciliation: net pay on the run | 936,803.51 | 944,350.95 |
| Reconciliation: salary file | 911,403.51 | 918,950.95 |
| Reconciliation: payroll expected | 1,103,530.78 | 1,111,078.22 |
| Variance (Oct against Sep): gross now / change | 941,803.51 / -14,696.49 | 949,350.95 / -7,149.05 (a new cause "Commission" 7,547.44) |
| Trend: October gross / net | 941,803.51 / 936,803.51 | 949,350.95 / 944,350.95 |
| Owner brief, board pack: October net, gross, year gross | as before | each +7,547.44 |
| Past runs, October record: gross, net | 941,803.51 / 936,803.51 | 949,350.95 / 944,350.95 |
| Payroll tools: element report, journal view (debits = credits), analysis (Oct), what-if baseline | gross 941,803.51 | gross 949,350.95, a Commission element and journal line |
| Employer cost; cost budget October actual and forecast bridge; inspection register | gross 941,803.51 | 949,350.95 |
| Home departments cost (adds up to gross) | adds to 941,803.51 | adds to 949,350.95 |

Details worth knowing:

- **Held out of the file.** Net is the file plus the held pay. A person
  who is held out keeps their commission in the held pay (BK3 left the
  held figure alone, which would not tie if someone were held). Tested.
- **Reconciliation.** The expected items and the Demo statement are
  worked out from the same lines, so the file's control debit and each
  credit carry the commission together and nothing new is unexplained.
  One true consequence: the person whose credit the demo bank sends back
  (emp-019, an existing case) is owed their whole pay, so that open
  exception grows by their commission (927.71). Tested.
- **Server check (Review).** The server works the run out from the stored
  records, which hold no commission. The screen's run is compared as it
  was before commission and the card now says so ("These are the figures
  before the commission added to this pay run."), so it still reads
  "Matches the server figures: net 936,803.51" with that sentence beside
  it. I chose this over showing a false mismatch.
- **Sign-off sentence.** "AED 12,149.05 less than September" now sits
  beside "AED 944,350.95" (956,500.00 less 944,350.95); it no longer
  contradicts itself.
- **The unit test that walks the readers** is
  `tests/unit/broker-bk4.test.ts` ("every reader of the October run
  reads the one run" and "the payroll tools and the cost views read the
  same run"): the run, headline, payslips, recon, reports, brief and
  board, run list, departments, element report, journal, analysis,
  what-if, employer cost, budget, inspection and server check, each
  compared with the one run, each working checked with the explain
  panel's own sum check. A reader added later is not found by a test, so
  the crawl above is the way to find it.

## 2. Hide amounts masks the reason lines

Review and Sign-off print the reasons through `useMaskText`, like every
other amount ("Commission from October statements: AED ..." is dots).
Unit test on the mask; e2e (desktop and phone) reads Review and Sign-off
with amounts hidden and finds no figure in the page.

## 3. Their split lines, for HR

The principal broker still opens the person's split page. For every other
seat that sees the card (HR) "Their split lines" is a button that opens
the person's lines in the card, read only (policy, kind, share), with the
caption "Split lines, read only"; the same on the payslip card. It never
lands on a refused page. The lines are the same ones the split page lists
(test: they add up to the person's commission). e2e (desktop and phone).

## 4. Payslip and person page

The payslip is now the run's payslip: a Commission earning line, Gross
pay, Net pay (the headline figure and the total), "Net pay by month" and
the person page's "Net pay, October 2026" include it; every line opens a
working, and the net and gross workings add up. First producer slot
(Rakib Uddin, from the slot table `SLOT_EMP`, nothing hard-coded):
net 12,650.00 becomes 15,013.64 (+2,363.64), gross the same. The card
below the slip keeps the Commission line and "Net pay with commission",
now equal to the headline. The payslip PDF also carries the line.

## 5. Producer performance, "Commission paid"

The column fills only when the October salary file is marked paid in the
books (`ledgerLog` "paid" for 2026-10). Until then a person whose
commission is in the run reads "In the pay run", and one that is not in a
run reads "Not in a pay run". The page note says so (the file word comes
through `say.ts`). The toast "Nothing was paid: this is the Demo" stays
true. e2e: principal broker sees "Not in a pay run", adds, sees "In the
pay run".

## 6. AW10 #9 and #10 wording (broker only)

`broker-paycom/runwords.ts`; each function returns the bank's own text
unless the active company is the broker (unit test: the bank reads
exactly the text it read; the golden shard is the second proof).

- One meaning for "held out": not in the salary file (no valid payment
  account). Sign-off, Held back: "1 person is held out of the file: no
  valid payment account". Review: the panel "People who cannot be paid
  in the file" (which also holds a person who IS in the file with an
  account that fails its check) now reads "People whose payment account
  needs a fix".
- "Checked by Finance" is Finance's step ("Finance has already checked
  this run."); the open items are "notes": Check: "6 notes are open on
  the run."; Sign-off row "Notes on the run".
- Pay: after a download that is not an issue the status says "Downloaded
  to read at 10:00. It is not issued yet."; a seat that is not HR sees "HR
  issues the file. The person who signed off the run does not."; while
  the reference box is empty, "Record where it went" has a line saying
  what to type.

## How the bank is proven unchanged

1. Every overlay returns its input object while no commission is added,
   and the bank can never add one (the card, area and state exist for the
   broker only). Unit test "the bank is the same object with no
   commission" asserts `toBe` for the data, run, reports, brief and board,
   run list, payroll tools, cost, budget and inspection, and pins the
   bank's net 933,730.94 and gross 938,680.94, and the old figures of
   the bank run.
2. The words: every broker-only line is a function that returns the
   bank's text for the bank (tested); the Pay step lines are guarded by
   `isBrokerNow()`.
3. One shared edit changes a type and a spread, not a result:
   `demo/data/recon.ts` builds `reconcile({ expected, statement, ...run })`
   (the run never carried these for the bank); `ReconRun` allows them.
4. The golden shard, never with GOLDEN_WRITE; `e2e/golden` untouched.

## Tests added or changed

- Added `tests/unit/broker-bk4.test.ts` (18) and
  `e2e/broker-bk4.spec.ts` (7 specs, desktop and phone) in the `broker`
  shard (`e2e/shards.d/broker-bk4.json`).
- Changed (one assertion, listed): `e2e/broker-paycom.spec.ts`: for HR
  the payslip card's "Their split lines" is now a **button** (it was a
  link HR could not open; AW10 #4); the check was `getByRole("link")`.
  Nothing else in an existing test was edited, skipped or removed.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm lines` | 0, "line length ok (max 80)" |
| `pnpm -r typecheck` | 0 (after the last merge) |
| unit batch from the brief plus `broker-bk4` | 0: 124 files, 1,673 passed, 1 skipped |
| `E2E_PORT=4481 ... golden` | first run: 1 passed, 1 failed (the bank's text spec for HR captured a "Loading" frame of the safety trainings page: a load-timing flake, no BK4 file involved); that spec run again alone: passed; no GOLDEN_WRITE. Not one clean full-shard exit 0 |
| `E2E_PORT=4484 ... ledger` | 0: 67 passed, 5 skipped (includes `broker-paycom`) |
| `E2E_PORT=4486 ... pay` | 0: 154 passed, 18 skipped |
| `E2E_PORT=4487 ... reports` | 0: 100 passed, 4 skipped |
| `E2E_COMPANY=broker E2E_PORT=4482 ... broker` | the default 15 minute limit timed out, so I ran it with `--timeout=60` (slow machine): **exit 1**, 381 passed, 1 skipped, 6 failed. All 6 are `e2e/broker-fx1.spec.ts` (3 specs, desktop and phone: the visitor's unfinished online quote task, the online purchase on Client 360, 44 px insurer picks). They come from another session's work (FX1) merged from `claude/broker-int`; they are about online quotes and phone targets, not the pay run, and none of my files is on those pages. I did not run them on a clean `claude/broker-int` to prove it. All 14 BK4 specs and the BK2 and BK3 pay specs pass |
| Crawl of 260 pages as HR after Add (own script) | no page error; only old figure left is the server check, on purpose |

Because of the open broker failures and the single golden flake, the
status above is DONE for the BK4 work but the shard table is not all
green: please read the rows.

## Screenshots

`docs/broker/look/bk4/` at 1440x900 and 390x844 (scale 1, each looked at
for the ones named): card before Add, split lines for HR, Review,
Sign-off, Reconciliation, Variance, Trend, payslip, person page, Review
with amounts hidden. No sideways scroll on any of them (measured).

## Left as it was

- The welcome tour's story (`welcome/story.ts`) builds its own clean run
  before sign-in; it is not the October run of a company.
- The parallel-run compare (reads a CSV you upload) and the API mock
  (`handlers-sif.ts`, WPS checker) build from the records, not from the
  run; unchanged, as in BK3.
- A report built later from a new package selector would need its own
  overlay; the crawl above is how to find it.
- Pension on commission is still not worked out (said in Why this
  figure). Arabic stays parked: the new words are English.
- The payroll journal VIEW (Reports) shows the commission as a salary
  cost line, because it is a view of the run's gross; the books keep
  the cost on 6420 (BK2) and move 2020 to 2110. Both say what they are.
