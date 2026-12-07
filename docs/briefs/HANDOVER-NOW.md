# Broker edition: controller handover (7 December 2026, about 23:30 UTC)

This replaces every earlier handover (the older one is `HANDOVER-H1.md`).
It is written for the next controller on a different Claude account, so
the owner never has to repeat anything. Read it top to bottom once.

Product: **MubinFlow**, an HR, payroll and finance product. Repository
`ahmadmhdnabilalzain-bot/HR-Payroll` (GitHub redirects to
`.../MubinFlow`). This work builds a **UAE insurance BROKER edition**
shown in a live demo tomorrow (8 December 2026). Default company:
**Sahra Demo Insurance Brokers** (`?tenant=sahra`, the plain address).
The bank edition **Zarqan Demo Bank** (`?tenant=zarqan`) must not change.

---

## 1. The owner's words and decisions (binding; do not ask again)

Full text: branch `claude/controller-briefs`, file
`docs/briefs/BROKER-OWNER-2.md` (last commit af2c8abe2). Summary:

- **Original scope** (morning): CRM (Client 360, renewals at 45/30/15
  days, cross-sell, omnichannel, claims status); sales (pipeline,
  multi-insurer quotations); back office (commission reconciliation,
  splits, premiums, VAT); motor (scanning, renewals, fleets,
  certificates); health (endorsements, networks, pre-approval); motor
  claims (intake, garage, cash, total loss, insurer dispatch, SLA
  timers); client portal (seat, app invite after payment, own cover,
  network, benefits, T&Cs, accept quotes, pay, start claims).
- **19:05**: clients are individuals AND corporates (company fleets,
  group medical in bulk, company contacts). Online lead to policy:
  campaign link by WhatsApp or email, a form with no account, motor
  uploads (registration card, test certificate, chassis), instant
  quotes from several insurers, choose (never "approve"), pay by card
  (simulated), policy issued, the app shows cover and the garage
  network. Health: compare plans like the big UAE comparison sites
  (never name them). Corporate requests: vehicle list or census.
  Realistic names and prices (research them). ONE system for the broker
  (finance, HR, everything). "You are the expert... upgrade it."
- **19:30**: the demo starts from a START SCREEN with three doors
  (customer, company, brokerage), each its own dashboard, one back end.
  All documents are real attachments (PDF or image) the "AI" reads and
  checks, with non-blocking notes (e.g. "the ID is expired"). An
  assistant chat on all three sides (e.g. "what hospitals in Sharjah are
  covered", then ask the specialty and propose).
- **20:10 decision**: the **sales team manager sees everything, assigns
  accounts and shares out new leads**; a **salesperson sees only their
  own leads and clients**.
- **20:50**: "The demo has to be perfect. So don't stop building until
  that is reached."
- **22:20**: "Why are we slowing down, use more sub sessions" (keep every
  slot busy).
- **~23:25 (latest)**: "Once the current running sub sessions are done,
  don't open new ones. Update the handover fully as I will continue from
  another Claude account. Make sure nothing is missed."
- **Standing rules**: deploy ONLY on the owner's plain words; Arabic is
  parked; no freezes or timelines; never ask the owner for passwords,
  keys or tokens; decide technical questions yourself, ask only business
  choices.

### Owner questions still open (defaults in force until answered)

1. Company contacts (HR contact and fleet contact): both currently see
   the whole company (staff medical and vehicles). Default: leave it,
   say it aloud in the demo.
2. The bank demo shows real UAE bank names on its salary-file page and
   an authority fine amount. Left alone because the bank is frozen.
3. A real AI service for reading documents and for the assistant: later
   decision. Today both are rule-based over the app's own data and
   labelled "Demo".
4. Deploy: only on the owner's word.

### Controller rulings already made (do not reopen)

- Insurers pay commission on their statements, so a premium remittance
  pays the insurer the FULL premium collected (Dr 2010 / Cr 1010); no
  commission is kept or booked again (BK1F, merged).
- One table maps sales slots to people: `apps/web/src/broker-book/
  staff.ts` (SL1). AH-01 Jerome Castillo, AH-02 Aisha Al Muhairi, PR-01
  Rakib Uddin, PR-02 Daniel Whitfield, PR-03 Nadia Siddiqui; sales team
  manager Vikram Menon (emp-016, the "manager" seat); principal broker
  Yousef Al Hammadi; HR Maryam Al Qassimi; finance officer George
  Haddad; accountant Khalfan Al Ghfeli.
- Health price: the Basic plan for the lowest salary band stays about
  AED 600 to 1,000 a year (the real market), labelled with its band;
  Essential and above for an individual about AED 3,600 to 18,000, a
  family of four about AED 9,000 to 43,000.
- Pinned figures that must never move: overdue premium AED 45,659.25
  across 6 invoices; commission on statements 12,315.18; expected
  12,304.38; splits 11,611.38; VAT on commission 620.22. Bank pay run:
  net AED 933,730.94, gross 938,680.94. Broker October pay run: net
  936,803.51, with commission added 944,350.95 (+7,547.44).

---

## 2. Rules for every change (from the owner and the codebase)

Security and git (verbatim owner rules):
- "Never deploy, push to the tracked branch or sync without the owner's
  plain words."
- "Only hr-payroll-* resources. NEVER touch manar-erp
  (srv-dbt3bcoae00c739i42gg) or the crons crn-dc2lkpek1f9s738cub4g and
  crn-dc24gqk9v7es73c8hfkg. Do not touch qdt-hub-preview."
- "Never push red into integration lines. Sessions push only to their
  own branches. Never open a pull request unless the owner says 'open
  the pull request'."
- GitHub: only `gh api` REST works (no `gh pr`, `gh issue`, GraphQL).

Product language: UAE only; British spelling; never the word "approved"
(use accepted, agreed, signed off, chosen); fictional data, every
company and insurer carries "Demo"; no real insurer, TPA, hospital,
bank, authority, payment-provider or competitor names; simulated things
labelled "Demo"; no promises or compliance claims; plain dates
("27 October 2026") and names, never ISO dates or raw ids.

Code: lines at most 80 characters (`pnpm lines`); design tokens only;
44 px tap targets; hover only inside `@media (hover: hover)`; money in
integer fils; no `Date.now` outside `main.tsx`; user-facing words in
words files (arabic-audit test); loading states use the Skeleton
(ui-conformance); printing goes through `src/pdf` (pdf-official forbids
`window.print()`); new modules need a row in
`docs/specs/module-inventory-map.md` (module-wiring-doc); core never
imports optional modules (module-boundary); the CRM folder is reached
only through allowed files (crm-boundary, crm-removal manifest).

Tests: never weaken, skip or delete; the bank golden must stay
byte-identical (never set `GOLDEN_WRITE`). Every spec must be in a shard
list under `apps/web/e2e/shards.d/` (`node scripts/e2e-shard.mjs verify`
must name no spec "in no shard"). Specs that open the plain broker
address must go through the start screen with
`apps/web/e2e/broker-start-helpers.ts` `pastStart(page, /Sign in as\s*X/)`.

---

## 3. Where things are

| What | Where |
|---|---|
| Candidate (integration) | `claude/broker-int` = **63fd30e59** |
| Last fully green line | `claude/broker-green` = 8cb9dae2b (old) |
| Deployed site | Render static site `srv-dc3urhajnfac73avp20g` (hr-payroll-demo-site-223y.onrender.com), builds branch `claude/quirky-wozniak-b7xkvr` (now 9f098ffd7, old), autoDeploy OFF, build `pnpm --filter @payroll/web build` (vite build), only env var NODE_VERSION, so it opens on Sahra |
| Owner direction | `claude/controller-briefs`: `docs/briefs/BROKER-OWNER-2.md` (+ this file) |
| Builder and fixer reports | `docs/broker/reports/<NAME>.md` (on each branch, merged ones on broker-int) |
| Walk and audit reports | `docs/broker/runs/<NAME>.md` on `claude/broker-<name>` |
| Demo script | `docs/broker/DEMO-SCRIPT.md` (D3, written on 82954173c; needs a final pass) |
| Controller tools | `docs/broker/controller-tools/` (below) |

Controller tools (copied here from the old controller's scratch space):
- `smoke.mjs <base-url>`: opens bank and broker as several seats; prints
  "SMOKE OK".
- `routes.mjs <base-url> [seat]`: opens every broker route as a seat,
  fails on refusals or page errors; prints "ROUTES OK". It sets the seat
  in localStorage (`signedIn`); `as:Name` signs in through the page.
- `start-look.mjs`: screenshots the start screen and its doors.
- `ckpt.sh`: the full checkpoint (unit, golden, broker, ledger,
  security-controls, core shards), about 60 to 70 minutes on 4 cores.
- `unit-gate.txt` (205 unit files) and `guards.txt` (35 source-scanning
  guard tests): run both before every push to broker-int.

These scripts import `@playwright/test`: run them from a folder whose
`node_modules` resolves it (e.g. symlink `apps/web/node_modules`).

### Merge routine (what the old controller did every time)

1. In a worktree on a local branch tracking `claude/broker-int`:
   `git fetch origin claude/broker-<x> && git diff --stat
   HEAD...origin/claude/broker-<x>`; read every change to shared files
   (anything outside `apps/web/src/broker-*`, `docs/`, broker tests),
   and the report's "bank" section. Merge with `git merge --no-edit`.
2. Gates: no conflict markers; `pnpm lines`; `pnpm -r typecheck`;
   `(cd packages/demo-data && npx vitest run)`; from `apps/web`:
   `npx vitest run $(cat ../../docs/broker/controller-tools/unit-gate.txt)`
   (it already includes the guards); `node scripts/e2e-shard.mjs
   verify`; build the production way `env -u VITE_DEFAULT_COMPANY pnpm
   exec vite build`; serve `apps/web/dist` (`pnpm exec vite preview
   --port 4475`); `node smoke.mjs http://localhost:4475` and
   `node routes.mjs http://localhost:4475`; run the merged branch's own
   specs against the preview:
   `E2E_BASE_URL=http://localhost:4475 npx playwright test <spec>
   --trace off` (read the full output, not only the last line).
3. Push: `git push origin HEAD:claude/broker-int`.
4. After a merge batch, run `ckpt.sh` on the new candidate; when it
   passes in full, push that commit to `claude/broker-green`.

---

## 4. State right now

### Candidate 63fd30e59 contains (all merged and gated)

Start screen with three doors (EN1); customer, company and brokerage
dashboards; online motor (PF1) and health (PF2) purchases; corporate
fleet and group-medical requests (CO1); documents read with notes
(DOC2); assistant on all three sides (AI1); campaigns with personal
links (CMP1); manager vs salesperson own book on clients, Client 360,
leads, pipeline, quotations, renewals (OB1); insurer accounts and
premium remittance, cancellation with refund and clawback, documents
expiring (BK1, BK1F); producer commission into the pay run and the
payslip, producer performance (BK2); the salary file and pay headline
carry commission (BK3); plain dates and names (DT1); fixes from the
motor and company walk (FX1); the demo script (D3); plus every earlier
broker feature (renewals, claims desk, motor and medical claims, fleets,
group medical, CRM for a broker, consent, commission reconciliation,
premiums).

### Checkpoint on 82954173c (one commit before BK3 and D3)

Unit 869 files / 10,906 tests PASSED; golden PASSED; then FAILED:
- broker shard: `e2e/broker-fx1.spec.ts` (3 tests, desktop and phone):
  the follow-up task "Follow up the unfinished online quote" not found;
  "Receipt RCT-F0001" not found on Client 360; "Place with insurer" not
  found for the account handler.
- ledger shard: `e2e/broker-paycom.spec.ts` (every test): waits for
  "Sign in as Maryam/Yousef/Noura/Jerome" and times out.
- security-controls shard: `e2e/broker-portal.spec.ts:105` "the handler
  shares, the client accepts, the producer binds".
- core shard: still running at handover.
Diagnosis (checked against the preview): all are merge interactions,
not product bugs found yet. broker-paycom opens the plain address and
expects the sign-in page, but the start screen (EN1) now comes first:
add `pastStart` before each sign-in click (as was done for
broker-bk1.spec.ts and broker-book.spec.ts in 82954173c). broker-fx1 and
broker-portal most likely meet the own-book rule (OB1: the account
handler no longer sees clients outside his book, so the client or
placement the spec uses must be one in his book) and the start screen.
SL1's report says the same 6 broker-fx1 failures predate its change.
**Fix these specs first** (keep every check, change only the seat path
or pick a client in the seat's book), then rerun ckpt.sh to make the
first new green line.

### Sessions still running or finished but NOT merged (old account)

They belong to the old account: the new account cannot message or
archive them, but each pushes its own branch `claude/broker-<name>` and
writes `docs/broker/reports/<NAME>.md` with first line `STATUS: DONE`.
Merge them with the routine above when that line is there. No new
sessions should be opened by the old account (owner's instruction).

| Name | Branch | Job | State at 23:30 |
|---|---|---|---|
| SL1 | claude/broker-sl1 (f7789ed93) | one slot-to-person table across own book, pay commission, splits, performance, sign-in | DONE, not merged |
| FX2 | claude/broker-fx2 | public journeys: "Sample documents" link sent a prospect to the STAFF sign-in (HIGH leak); sample files for prospects; reader notes; journey bar; numbering; 44 px checkboxes; company-form reader; sample chassis must be 17 chars | finishing |
| FX3 | claude/broker-fx3 | assistant: answers by policy kind, family members, renewal, network by emirate and specialty, plain dates, plan names, stays in scope; broker side through visibleBook with the own-book rule | finishing |
| FX4 | claude/broker-fx4 | customer app: network tile, dead "Coming next" tile, "Get a new quote" refused when signed in, Ask button covers content and the bottom bar, network per policy, excess wording, documents PDFs, papers, believable message threads | running |
| FX5 | claude/broker-fx5 | company app: vehicle requests reach staff, quote actions signed in, documents and certificates open, premium agrees staff vs company, endorsement counts, leaver dependants, expired registrations, switch view | finishing |
| FX6 | claude/broker-fx6 | back-office finance: aged receivables read premiums, insurer accounts vs ledger, commission words, outside-agent pages, one role title per person, 44 px | finishing |
| FX7 | claude/broker-fx7 | health and campaigns: personal link greets and prefills (HIGH), results count, two purchases in one tab, compare on phone, online leads to the manager's queue, net-of-VAT pipeline, one invoice and receipt number, held premium, plan differences, price bands, campaign buyer who is already a client | running |
| FX8 | claude/broker-fx8 | staff page layout: page container on five pages, medical claim page, producer performance chart and table, quotation builder grid, seeded online quotes, phone shell, real buttons | running |
| FX9 | claude/broker-fx9 | sales vocabulary and navigation: one quotation number and status set, open quotations count, one name per page, renewals pages, Clients twice, Inbox vs Tasks, calm headers; writes docs/broker/VOCABULARY.md | running |
| OB2 | claude/broker-ob2 | own-book rule on EVERY page (tasks, Home to-do, bell, premiums, past due, invoices, group medical, fleets, documents expiring, client app access, sales overview, online quotes, leads queue); start screen footer and titles | running (HIGH: owner's 20:10 decision) |
| BK4 | claude/broker-bk4 | commission in the pay run agrees everywhere (reconciliation, variance, trend, sign-off sentence), Hide amounts masks the reason lines, HR can read split lines, payslip headline, "Commission paid" only when paid | running |
| CP2 | claude/broker-cp2 | wording audit of every page, fixes words | running |

Expect merge conflicts between these (they touch neighbouring files);
merge one at a time, gate after each batch of two or three, and when a
conflict is not obvious keep both behaviours and rerun that branch's
specs. Where two fixers changed the same words, `docs/broker/VOCABULARY.md`
(FX9) decides.

### Findings that are assigned but must be re-checked after merging

Source reports (read them; each finding has page, seat, expected, saw):
`claude/broker-aw10` AW10 (back office), `claude/broker-aw11` AW11
(customer door), `claude/broker-aw12` AW12 (company door),
`claude/broker-aw13` AW13 (brokerage door, every seat),
`claude/broker-aw14` AW14 (health and campaigns), `claude/broker-v7` V7
(visual audit of every page, with a ranked top ten). Not fixed by anyone
on purpose: AW9 #13 and AW12 #10 (contact roles: owner question 1); AW9
#14 (bank's module-off page wording: bank frozen).

### Demo "do not" list until the fixes above are merged

- The "Sample documents to try" link on the public quote pages (FX2).
- Pay pages, payslip and salary file after "Add to this pay run"
  (BK3 merged the file and headline; BK4 does the rest).
- Company document downloads and fleet certificates (FX5).
- Health campaign personal links (FX7).
- As a salesperson, show only the client list and Client 360 (OB2).
- Producer performance on a phone (FX8).

---

## 5. What remains, in order

1. Fix the failing specs above (start screen and own-book paths) and get
   a full green checkpoint; push it to `claude/broker-green`.
2. As each running session reports DONE: merge (routine in section 3),
   gate, push. Recommended order: SL1, FX2 (leak), OB2 (owner rule),
   FX3, FX6, BK4, FX5, FX4, FX7, FX8, FX9, CP2 (wording last, it touches
   everything).
3. Walk every door again after the merges, as a demanding audience, at
   1440 and 390 wide: customer (individuals, online motor and health,
   assistant), company (both contacts, requests reaching staff),
   brokerage as every seat (manager vs Jerome vs Aisha on every page,
   finance, HR with commission in pay), and the bank (nothing changed).
   Fix what the walks find. (The new account may open its own sessions
   for this; the old account opens none.)
4. Refresh `docs/broker/DEMO-SCRIPT.md` against the final candidate:
   every figure and number copied from the screen, the "Do not click"
   list emptied or honest, the start-screen names (Vikram Menon is the
   sales team manager; Aisha Al Muhairi and Jerome Castillo the two
   salespeople on the door).
5. Last full checkpoint; push green.
6. Deploy only when the owner says so: the deployed site builds
   `claude/quirky-wozniak-b7xkvr`; moving it means pushing the green
   commit to that branch and triggering a Render deploy of
   `srv-dc3urhajnfac73avp20g` (autoDeploy is off). Both need the
   owner's plain words.

---

## 6. Lessons that cost time tonight

- Specs in shards the checkpoint did not run went stale silently;
  `ckpt.sh` covers golden, broker, ledger, security-controls and core
  only. The other shards (people, pay, reports, payables, crm,
  broker-comms, broker-medical, broker-docs, broker-docread) were last
  run by R7 on c312198b0 and passed except one fixed spec; run them
  again before the demo.
- Guard tests (module map, Skeleton, official PDF, boundaries) caught
  merges that only the full unit run sees: always run `unit-gate.txt`.
- Each new feature that changes how pages open (the start screen, the
  own-book rule) breaks older specs that assumed the old path: expect
  it after every such merge.
- Sub-sessions treat messages from the controller as non-user input and
  may decline widened scope (BK3 did): put the full task in a NEW
  session's first prompt instead.
- About 13 sessions can run at once; a refused session keeps its prompt
  and starts after "please start on the task in your first message".
- Read the whole test output; one summary line can hide failures.
