STATUS: DONE

# BK1: insurer accounts, policy cancellation, documents expiring

Branch `claude/broker-bk1` (from `claude/broker-int`; merged again at
ad727f410 before the final checks). No sub-agents, no pull request, no
deploy. The bank (Zarqan) and `e2e/golden` are untouched; every new
module is ON for the broker sector only. No pinned figure moved: overdue
AED 45,659.25 across 6 invoices, commission received 12,315.18,
expected 12,304.38, splits 11,611.38, VAT 620.22 (the Home still shows
45,659.25 with the new tile in place).

First checked what exists (BO1.md, CM1.md; PR1.md and GM1.md are not
in the tree, so GM1's path was read from the code): the commission
journals and the ledger's broker sources (BO1), the premium book's
`bkprem-endorsement-invoice` and `withEndorsed` (GM1). Extended those;
no second ledger and no second invoicing route.

## What I built

### 1. Insurer accounts and premium remittance (`broker-insurers`)
- Pages (`#/broker-insurers/...`): `overview` (one row per Demo
  insurer: collected, commission kept, net due, remitted, still to
  remit, with a total), `insurer/<id>` (stats, tabs Policies, Receipts
  and credit notes, Remittances, About; "Why this figure" on still to
  remit), `prepare[/<insurer>]` (insurer, period, what it would carry),
  `remittance/<id>` (lines, Demo payment file with download, journal
  preview, release), `statement/<insurer>` (statement of account on the
  Paper template, "Print or save as PDF").
- Arithmetic (`model.ts`, pure, fils, engine `mulDiv`): a client payment
  is split into net premium by the invoice's own net/total, by running
  total, so a paid invoice adds up to its net to the fil; commission =
  the insurer's rate for the line of cover (the data's
  `commissionBps`) half up, VAT 5% on that commission; a credit note
  (cancellation, deleted member) is a negative line. For every line
  `net = collected - commission - vat`; for every insurer
  `still to remit = collected - commission kept - remitted`.
- Months before the demo month are "remitted in the past" (Demo
  history, said so on the page and in "Why this figure"); the demo
  month is open.
- Prepare (back office or principal broker) stores a remittance with
  its lines; the same lines cannot be prepared twice. Release is the
  principal broker only, and never for the person who prepared it. The
  button reads "Release (principal broker only)" and its disabled
  reason is on the page; the prepare button reads "Prepare remittance
  (back office prepares, the principal broker releases)". Undo of the
  prepare (until released) and of the release.
- Ledger (BO1's path): a RELEASED remittance posts
  `broker:remit:<id>`: Dr 2010 premium payable (collected); Cr 1010
  bank (net paid); Cr 4010 commission income kept; Cr 2310 VAT on it.
  Balanced for receipts and credits (a negative net swaps sides). New
  ledger source `broker-remittance` (series RM, words, "What the broker
  posts" row). Preparing posts nothing.
- State: `bkRemit` and four reducers in the module's `kernel.expect.ts`.
  Seats: gm, finance officer, accountant (`nav/seats.ts`), group "back
  office" in `nav/broker-places.ts`.
- Bank file and payments are Demo: the file's first line is "DEMO
  PAYMENT FILE. NOT SENT TO ANY BANK."

### 2. Policy cancellation (inside `broker-premiums`)
- "Cancel this policy" on the policy page (Client 360 policy detail):
  reason (sold the car, left the country, replaced, other), the day the
  cover ends, live figures and "Why this figure" (days left / days in
  the term, net premium x days left / term half up, VAT 5%).
- Through the existing premium book path: `bkprem-cancel` raises a
  credit note `CN-2026-xxxxx` as GM1's endorsement credit notes do
  (`endorsed`, `withEndorsed`), and its ledger journal is the existing
  `endorse-credit` one. The commission clawback (the insurer's rate on
  the refund, plus VAT) is the credit line of the insurer account and
  statement of account. `bkprem-cancel-send` ("Send to the insurer
  (Demo)") ends the undo; `bkprem-cancel-undo` removes the cancellation
  and its credit note until then. State is inside `bkPrem`
  (`cancelled`), so no new state key; the three reducers are in
  `broker-premiums/kernel.expect.ts`.
- Status "Cancelled" (BROKER-STATES word) on the policy page, Client
  360 (profile and list) and the Home facts (policies in force and
  renewal windows move); the credit note shows in the premium list.
- A client's policy row opens the policy page, where the cancel panel
  is; Client 360 itself shows the new status.

### 3. Documents expiring (`broker-expiry`)
- `#/broker-expiry/list` "Client documents expiring" (named so it does
  not clash with HR's own expiry list): Emirates IDs and residence
  visas (clients and group members) and vehicle registrations, from the
  dates in the data: "Expiring in 30 days" and "Expired". A handler
  sees own clients; the principal broker and the sales manager see all.
  Per row: "Make a task for the handler" and "Draft a reminder (Demo)"
  (text shown, nothing sent), each with an undo. Home tile "Client
  documents expiring" for the principal broker and for the handler, and
  a To-do line for both.
- Trade licences of company clients carry no expiry date in the data
  set, so none is listed (the data was not changed).

## Tests added
- `tests/unit/broker-bk1-remit.test.ts` (14): arithmetic per line and
  per insurer, exact net on paid invoices, rate and VAT in fils,
  prepare/release/undo, no double prepare, journals balance (receipts
  and credits, several rates), ledger accounts, only released and only
  broker, series RM, release rule, payment file.
- `tests/unit/broker-bk1-cancel.test.ts` (11): refund maths, a
  hand-worked case (91 of 365 days: 91,000 net, 4,550 VAT, clawback
  10,920 + 546), edges, "Why this figure" adds up, credit note and its
  journal balance, Cancelled status, once only, undo until sent, the
  clawback on the insurer's account, no credit note for a nil refund,
  audit lines, Home moves (one policy fewer in force, overdue untouched).
- `tests/unit/broker-bk1-expiry.test.ts` (7): the 30-day window edges
  (30 in, 31 out, today in, yesterday expired), the sample book, words,
  task and reminder steps and undo, audit, Home facts.
- `e2e/broker-bk1.spec.ts` (6 tests, desktop and phone, in the broker
  shard): accounts and insurer page, prepare (back office) then release
  (principal broker) with the disabled reason, cancel a policy and see
  the credit note and then no undo after send, documents expiring task
  and reminder, wrong seat and bank see nothing, Hide amounts.

## Checks (real exit codes)
- `pnpm -r typecheck`: 0
- `pnpm lines`: 0 (line length ok, max 80)
- Unit, after the last merge (120 files, 1623 pass, 1 skipped, 0
  fail), exit 0: all `tests/unit/broker-*` (with my three new files),
  module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css,
  crm-removal, boundaries, kernel-registry, tenant-*,
  broker-p1-consistency, ledger*, nav*, home*, crm*. (An earlier run
  failed `arabic-audit` on English text inside my JSX; the words were
  moved into `words.ts` files and the run repeated clean. I did not add
  an allow-list entry anywhere.)
- demo-data vitest: not run, `packages/demo-data` is not touched.
- Browser specs against my server (broker build, port 4545): `e2e/
  broker-bk1.spec.ts`, `broker-premiums.spec.ts`,
  `broker-commission.spec.ts`: 40 passed, 0 failed (desktop and phone,
  before the last merge). After the layout change `broker-bk1` was run
  again: 6 desktop and 6 phone passed; after the last merge it also
  ran inside the broker shard below.
- `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` (after the
  last merge): exit 0, 219 passed, 1 skipped (my spec is in
  `e2e/shards.d/broker.json`).
- `node scripts/e2e-shard.mjs ledger` (bank build, after the last
  merge): exit 0, 51 passed, 5 skipped.
- `node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE: exit 0, 2
  passed. `apps/web/e2e/golden` has no change on this branch.
- Screenshots (Playwright, deviceScaleFactor 1, 1440x900 `d-*.png` and
  390x844 `p-*.png`) in `docs/broker/look/bk1/`: Home (principal
  broker), insurer accounts, one insurer, prepare, remittance,
  statement of account, documents expiring, cancel panel, policy
  cancelled. I looked at each: no sideways scroll, 44 px controls,
  figures masked under Hide amounts (browser spec). Two things I fixed
  after looking: the statement and prepare pages sat outside the page
  frame, and receipts showed a "+" sign.

## What the presenter clicks (about 4 minutes)
1. Sign in as the principal broker (Yousef). Home: "Client documents
   expiring" tile (75 in 30 days, 32 expired) beside Overdue premiums
   AED 45,659.25, unchanged.
2. Insurance > Back office > "Insurer accounts" (Money rail, Pay >
   Insurer accounts for the back office): per insurer collected,
   commission kept, net due, remitted, still to remit. Click "Why this
   figure" on a still-to-remit figure, then the insurer name.
3. Najma Demo Insurance: tabs Policies and Receipts and credit notes
   (drill-down), then "Prepare a remittance", period October 2026, press
   "Prepare remittance (back office prepares, the principal broker
   releases)". (For the full story sign in as the finance officer, George,
   to prepare.)
4. Remittance REM-001: the "Release (principal broker only)" button is
   disabled with its reason when the person who prepared it, or the back
   office, looks at it; open "Payment file (Demo)" and "Journal" (Dr 2010,
   Cr 1010, Cr 4010, Cr 2310). Switch to the principal broker (if it was
   the back office who prepared) and press Release; Ledger > Journals
   shows "Premium remitted to an insurer" (series RM).
5. "Statement of account" for Najma: "Print or save as PDF".
6. Insurance > Clients > any client > a policy: "Cancel this policy",
   reason "Sold the car", cover ends today; read the refund and press
   "Why this figure"; press "Cancel this policy".
7. The page now says "Policy cancelled": credit note CN-2026-xxxxx (a
   link into the premium book), the commission taken back, status
   Cancelled on the policy and Client 360, one policy fewer in force on
   Home. "Undo the cancellation" works; "Send to the insurer (Demo)"
   closes the undo.
8. Back to Najma's account: the cancellation is a credit line with the
   commission taken back (negative), so still to remit is lower.
9. Sign in as an account handler (Jerome): Insurance > Clients > "Client
   documents expiring": "Make a task for the handler" and "Draft a
   reminder (Demo)" on a row; the Home tile and To-do line agree.

## Decisions and things left open
- Remittance basis: the net premium (before VAT) is what the broker
  holds for the insurer; the VAT on premium stays on the premium
  invoices, as the existing premium journals post it (Cr 2310). The
  commission kept carries its own 5% VAT.
- Commission kept is posted as income (4010) when a remittance is
  released. The insurer statements path (CM1/BO1) already earns the
  same commission when a statement arrives; the two are not netted in
  this build. Before a real use the statement lines for kept commission
  should be marked "kept at remittance". Nothing posts until a
  remittance is released, so the pinned commission figures are
  unchanged.
- "Remitted in earlier months" is simulated history (everything dated
  before the demo month), said so on the pages.
- Only invoices of policies in the data set are remitted (a policy
  issued in Bind and issue has no insurer link in the premium book).
- Trade licences of company clients have no expiry date in the data;
  the broker's own papers (DB8) are in HR's list. Nothing was invented.
- Cancel is offered to the principal broker, the sales manager and
  producers or handlers (not HR, IT or read-only). The cash-flow page
  counts only the data set's own cancellations as "credited"; a story
  cancellation shows as a credit note in the premium list and the
  journals (as GM1's endorsement credits do).
- Arabic is parked (owner's rule): `ar` labels repeat the English text.
