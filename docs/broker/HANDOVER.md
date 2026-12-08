# Broker edition: controller handover (8 December 2026, about 03:00 UTC)

This replaces every earlier handover (older ones: `HANDOVER-H1.md`, and
the 7 December 23:30 version in git history). It is written for the next
controller, possibly on a different Claude account, so the owner never
has to repeat anything. Read it top to bottom once.

Product: **MubinFlow**, an HR, payroll and finance product
(mubinflow.ae). Repository `ahmadmhdnabilalzain-bot/HR-Payroll` (GitHub
redirects to `.../MubinFlow`). This work builds a **UAE insurance BROKER
edition** for a live client demo on **8 December 2026**. Default company:
**Sahra Demo Insurance Brokers** (`?tenant=sahra`, the plain address).
The bank edition **Zarqan Demo Bank** (`?tenant=zarqan`) must not change.

**Deploy state**: DEPLOYED 8 December 2026 03:39 UTC, commit 58e0daba1,
Render deploy `dep-dcbnnpjrjlhs73c3k8b0`, live checks green (4.5).

---

## 1. The owner's words and decisions (binding; do not ask again)

Full text: branch `claude/controller-briefs`, file
`docs/briefs/BROKER-OWNER-2.md`. Summary, oldest first:

- **Original scope** (morning 7 Dec): CRM (Client 360, renewals at
  45/30/15 days, cross-sell, omnichannel, claims status); sales
  (pipeline, multi-insurer quotations); back office (commission
  reconciliation, splits, premiums, VAT); motor (scanning, renewals,
  fleets, certificates); health (endorsements, networks, pre-approval);
  motor claims (intake, garage, cash, total loss, insurer dispatch, SLA
  timers); client portal (seat, app invite after payment, own cover,
  network, benefits, T&Cs, accept quotes, pay, start claims).
- **19:05**: clients are individuals AND corporates. Online lead to
  policy: campaign link by WhatsApp or email, a form with no account,
  motor uploads, instant quotes from several insurers, choose (never
  "approve"), pay by card (simulated), policy issued, app ready. Health
  compared like the big UAE comparison sites (never name them). Company
  requests from a vehicle list or census. Realistic names and prices.
  ONE system for the broker (finance, HR, everything).
- **19:30**: START SCREEN with three doors (customer, company,
  brokerage); real attachments read with non-blocking notes; an
  assistant on all three sides (e.g. hospitals in Sharjah, then
  specialty).
- **20:10 decision**: the **sales team manager sees everything, assigns
  accounts and shares out new leads**; a **salesperson sees only their
  own leads and clients**.
- **20:50**: "The demo has to be perfect. So don't stop building until
  that is reached."
- **22:20**: "use more sub sessions".
- **~00:30 8 Dec**: online quote links confirmed as a wanted feature
  (prospects get a self-service quote link; the owner only wanted to
  confirm it).
- **00:55**: "later our AI will be live of course. Arabic is later too.
  But home insurance, offices, factories are needed" (built tonight: PL1
  home, PL2 offices/shops/factories/warehouses). "Use more sub sessions
  in parallel, haiku and sonnet depending on tasks."
- **01:05 (deploy word)**: "once all these current running sub sessions
  are green and merged, update handover fully, then deploy." Order:
  merge green, full checkpoint, this handover, then deploy.
- **~01:30**: complained of a 30-minute stall: never block on one long
  foreground command; run long tests in the background and keep
  reporting.
- **02:20 to 02:45**: a client capabilities PDF (two A4 pages) was made
  and redesigned with real screenshots, then restyled to the
  mubinflow.ae brand (official wordmark, ink #10151c / paper #f4f6f8,
  yellow highlighter #f7c948, Montserrat). The owner said "pdf is good"
  and asked for the brand logo, which is done. Open: the contact line
  in the closing panel is a placeholder until the owner gives email,
  phone and website. Source: controller scratchpad
  `brochure/brochure2.html` (copy kept in `docs/broker/brochure/` if
  present); rebuild script `bx-pdf.mjs`.
- **Standing rules**: Arabic is parked; no freezes or timelines; never
  ask the owner for passwords, keys or tokens; decide technical
  questions yourself, ask only business choices.

### Owner questions still open (defaults in force until answered)

1. Company contacts (HR contact and fleet contact) both see the whole
   company. Default: leave it; the door says "Demo: roles are not
   narrowed yet."
2. The bank demo shows real UAE bank names on its salary-file page and
   an authority fine amount. Left alone because the bank is frozen.
3. A real AI service for reading documents and for the assistant: later
   ("our AI will be live of course"). Today both are rule-based over the
   app's own data and labelled "Demo".
4. Brochure contact details (email, phone, website).

### Controller rulings already made (do not reopen)

- Remittance pays the insurer the FULL premium collected (Dr 2010 /
  Cr 1010); commission comes on the insurers' statements (BK1F).
- One table maps sales slots to people: `apps/web/src/broker-book/
  staff.ts` (SL1). AH-01 Jerome Castillo (emp-017), AH-02 Aisha Al
  Muhairi, PR-01 Rakib Uddin (emp-018), PR-02 Daniel Whitfield (emp-014),
  PR-03 Nadia Siddiqui (emp-007); sales team manager Vikram Menon
  (emp-016, the "manager" seat); principal broker Yousef Al Hammadi;
  HR Maryam Al Qassimi; finance officer George Haddad; accountant
  Khalfan Al Ghfeli; Noura Al Kaabi and Rashid Al Dhanhani "Office
  manager".
- Health price: Basic plan for the lowest salary band about AED 600 to
  1,000 a year, labelled with its band.
- The pay run's own journal is built from the run BEFORE commission; the
  commission is posted once by its own journal (Dr 2020 / Cr 2110); the
  "Mark as paid" clearing (Dr 2110 / Cr 1090) takes both, so 2110 is
  zero after the file is paid (FX14).
- Pinned figures that must never move: overdue premium AED 45,659.25
  across 6 invoices; commission on statements 12,315.18; expected
  12,304.38; splits 11,611.38; VAT on commission 620.22. Bank pay run:
  net 933,730.94, gross 938,680.94. Broker October pay run: net
  936,803.51, with commission added 944,350.95 (+7,547.44); salary
  file with commission 918,950.95.
- Counts that changed ON PURPOSE tonight (new lines of business): home
  seeds add 5 policies (in force 82 to 87; renewals due in 15/30/45 days
  7/15/23 to 8/17/26); property adds 5 demo policies. Tests were updated
  to the new counts, nothing weakened.

---

## 2. Rules for every change (from the owner and the codebase)

Security and git (verbatim owner rules):
- "Never deploy, push to the tracked branch or sync without the owner's
  plain words." (The 01:05 deploy word covers tonight's deploy only.)
- "Only hr-payroll-* resources. NEVER touch manar-erp
  (srv-dbt3bcoae00c739i42gg) or the crons crn-dc2lkpek1f9s738cub4g and
  crn-dc24gqk9v7es73c8hfkg. Do not touch qdt-hub-preview."
- "Never push red into integration lines. Sessions push only to their
  own branches. Never open a pull request unless the owner says 'open
  the pull request'."
- GitHub: only `gh api` REST works (no `gh pr`, `gh issue`, GraphQL).

Product language: UAE only; British spelling; never the word "approved"
(use accepted, agreed, signed off, chosen); fictional data, every company
and insurer carries "Demo"; no real insurer, TPA, hospital, bank,
authority, payment-provider or competitor names; simulated things
labelled "Demo"; no promises or compliance claims; plain dates and
names, never ISO dates or raw ids.

Code: lines at most 80 characters (`pnpm lines`); design tokens only;
44 px tap targets; hover only inside `@media (hover: hover)`; money in
integer fils; no `Date.now` outside `main.tsx`; words in words files;
Skeleton for loading; printing through `src/pdf`; module-inventory-map
rows for new modules; core never imports optional modules; the CRM
folder never imports `broker-*` modules (use
`crm.state.crm.sector === "broker"`).

Tests: never weaken, skip or delete; the bank golden must stay
byte-identical (never set `GOLDEN_WRITE`). Every spec must be in a shard
list (`node scripts/e2e-shard.mjs verify`). Specs that open the plain
broker address must pass the start screen with
`e2e/broker-start-helpers.ts` `pastStart(page, /Sign in as\s*X/)`.

**Golden needs the BANK build.** `golden-text.spec.ts` opens the plain
address and expects the bank. The production build
(`env -u VITE_DEFAULT_COMPANY pnpm exec vite build`) opens on Sahra, so
golden run against it fails by design. Run golden with
`E2E_PORT=<p> node scripts/e2e-shard.mjs golden --rebuild` (the shard
runner builds the bank), then rebuild the broker build for previews.

---

## 3. Where things are

| What | Where |
|---|---|
| Integration line | `claude/broker-int` (see 4.1 for the commit) |
| Green line | `claude/broker-green` (see 4.5) |
| Deployed site | Render static site `srv-dc3urhajnfac73avp20g` (https://hr-payroll-demo-site-223y.onrender.com), builds branch `claude/quirky-wozniak-b7xkvr`, autoDeploy OFF, build `pnpm --filter @payroll/web build`, only env var NODE_VERSION, so the plain address opens on Sahra |
| Owner direction | `claude/controller-briefs`: `docs/briefs/BROKER-OWNER-2.md`; copy of this file as `docs/briefs/HANDOVER-NOW.md` |
| Builder and fixer reports | `docs/broker/reports/<NAME>.md` |
| Walk, audit and runner reports | `docs/broker/runs/<NAME>.md` on `claude/broker-<name>` |
| Demo script | `docs/broker/DEMO-SCRIPT.md` (D3; counts before home/property; refresh, see 5) |
| Vocabulary | `docs/broker/VOCABULARY.md` (FX9 decides words) |
| Controller tools | `docs/broker/controller-tools/` |

Controller tools: `smoke.mjs <url>` ("SMOKE OK"), `routes.mjs <url>`
("ROUTES OK"), `start-look.mjs`, `ckpt.sh` (unit, golden, broker,
ledger, security-controls, core: about 70 minutes on one machine; split
it across 4 Haiku runner sessions instead, see 4.3), `unit-gate.txt`
(all broker unit files plus the 35 guard tests; append every new
`tests/unit/broker-*`). Run the .mjs scripts from a folder whose
node_modules resolves `@playwright/test`.

### Merge routine

1. In a worktree on a local branch from `origin/claude/broker-int`:
   read the report and `git diff --stat HEAD...origin/claude/broker-<x>`;
   read every change outside broker modules; `git merge --no-edit`.
   Conflicts between two new lines of business: keep both. Between two
   fixers: keep both behaviours; words file versions win.
2. Gate (run the whole gate as ONE background script and read its log;
   never block): no conflict markers; `pnpm lines`; `pnpm -r typecheck`;
   demo-data vitest; unit-gate; `node scripts/e2e-shard.mjs verify`;
   broker build; preview on its own port; smoke and routes; the merged
   branch's specs plus neighbours against the preview; ledger shard on
   the bank build when ledger or pay code changed; golden on the bank
   build. Specs rewrite `docs/broker/look/*` screenshots as they run:
   `git checkout -- docs/broker/look` afterwards, do not commit them.
3. Push: `git push origin HEAD:claude/broker-int`. Archive merged
   sessions.

---

## 4. State right now

### 4.1 Merged tonight (all gated, on `claude/broker-int`)

Earlier (before 01:00, candidate 762a86f8c): start screen (EN1), online
motor (PF1) and health (PF2), corporate requests (CO1), document reading
(DOC2), assistant (AI1), campaigns (CMP1), own book (OB1), insurer
accounts and remittance (BK1, BK1F), commission into pay (BK2, BK3),
plain dates (DT1), SL1, FX1 to FX8, CP2, demo script D3.

After 01:00:
| Batch | Commit | Contents |
|---|---|---|
| 1 | 303346ccd | FX9 (one sales vocabulary: "Invoiced clients", "Renewals list", Inbox, Notices, one quotation number and status set), OB2 (own-book rule on every page; one refusal page `broker-book/Refusal.tsx` BookRefusal) |
| 2 | 89c7faf98 | PL1 (home insurance: public `#/get-quote/home`, app, claims, staff, 5 seeded policies), BK4 (commission in every pay page, payslip, report, Hide amounts), FX10 (old specs; real bug: client-accepted opportunity hidden from its handler, `crm/book-world.ts`), FX11 (client Sign out showed the STAFF ROSTER: fixed; signed-out `#/client` addresses go to the start screen; "Get a new quote" choice page `#/client/get-quote` with motor, health and home; online health buyers get the assistant), FX12 (company messages reach staff Client 360, the handler's tasks, staff replies return) |
| 3 | see 4.5 | PL2 (company property: `#/get-quote/property`, `#/client/request/property`, staff `#/broker-property`, four Demo insurers, survey flag, bind, `PN-PRP-2026-nnnn`, premium book line "Company property"), FX13 (assistant "Show all on the network page" opened the motor policy: now the medical policy; Ask button no longer covers the last card at 390), FX14 (2110 cleared in full on "Mark as paid"; Home decision card reads the run with commission), qx1 spec clicks the "Version 1" chip exactly |

Merge decisions taken tonight (keep them):
- FX3's assistant code kept over FX4's; FX2's date field and 44 px
  checkboxes kept over FX7's; words-file plurals kept over CP2's; FX8
  chart labels by first name; CRM Nudges uses the CRM sector, not a
  broker import; FX6: branch managers read "Office manager".
- PL1 + FX11: one book layering adds health buyers (FX11
  `withHealthSales`) and home buyers (PL1 `withHomeSales`) for both the
  client app (`useLiveBook`) and the assistant (`visibleBook`).
- PL1 + PL2: every line list keeps both home and property. In the
  premium book the cash-flow table rows are motor, medical, home;
  property invoices carry the label "Company property" (PL2's choice,
  no own row).
- OB2 + FX10 both moved `broker-fx1` to the manager seat; OB2's wording
  kept. FX8 + BK4 in `broker-paycom/Performance.tsx`: FX8's name and
  role label, BK4's paid column.
- OB2's past-due check reads "6 of 6" after FX9 dropped "N in the list".

### 4.2 Pre-existing failures found tonight and fixed

broker-fx1 64/96/197 and broker-portal:105 (FX10), broker-assist:36 and
broker-fx4:51 (FX13, both real product bugs), broker-qx1:65 (spec clicked
an ambiguous "Version 1"). R8 (847 tests outside the checkpoint) and R9
(the checkpoint) on 762a86f8c found nothing else.

### 4.3 Checkpoint on the final candidate

Split across Haiku runners on commit 14b74ee8d (branch
`claude/broker-cand3`): C1 unit + golden + ledger, C2 broker shard
(`--timeout=60`), C3 security-controls + core + pay + crm, C4
broker-comms/medical/docs/docread + reports + payables + people.
Reports `docs/broker/runs/C1.md` to `C4.md` on `claude/broker-c1` to
`c4`. Result: see 4.5.

### 4.4 Walk findings left open (medium and low; for after the demo)

Sources: `claude/broker-aw15` (customer door), `aw16` (company door),
`aw17` (back office), each `docs/broker/runs/AW1x.md` with pictures. All
HIGH findings were fixed (FX11 to FX14). Still open:
- Customer (AW15): a cancelled policy shown first for Mazen, and a
  certificate in another member's name (#4); a new motor policy's terms
  say "Ask your account handler" instead of the quote's terms (#5);
  online health numbering `PN-MED-2026-0001` / `RC-ON-0001` and no
  certificate or receipt download on its done page (#6); "Dental AED
  0.00" where the plan says Not covered (#7); "Open on My cover" link
  26 px high (#8); raw payment link text, mixed receipt numbering, claim
  number styles, photo list count (old #16, #21); the start screen has
  no quote button itself (#28).
- Company (AW16): Emirates ID read as a trade licence still adds an
  expiry note (#20); e-card watermark over the valid-to date (#24);
  census CSV with ISO dates (#25); same "checks it today" line on every
  request (#26); insurer lists cross lines (#30); opportunity term and
  contact details (#22).
- Back office (AW17, walked BEFORE BK4 and FX14; BK4 says it fixes
  #3, #4, #7, #8, re-check): Hide amounts reason lines; HR refused on
  the split-lines page; payslip headline without commission; "Commission
  paid" before paid; Review counts (#9); one title per person for eight
  people (new #3); 44 px on HR pay pages (new #6); "General Manager"
  wording (#15); the bank seat's commission page wording (#18); past-due
  list total (#19); CRM templates tab strip shows payroll tabs (#20).

### 4.5 Final state

| Item | Value |
|---|---|
| Final candidate on `claude/broker-int` | the commit that adds this filled-in table (tip of the branch at deploy; batch 3 + Arabic labels fix 81404eeab + this handover) |
| Checkpoint on 14b74ee8d (code identical to final except the qx1 spec fix and the two Arabic labels, each verified on its own) | C1 unit 11,174 passed, 1 real failure (arabic-parity: two English labels in the Arabic premium-book file; fixed in 81404eeab, full unit suite re-run green); golden 2/2; ledger 67 passed. C2 broker shard 477 passed, 2 failed = qx1:136 (stale spec, fixed in be139a8c0, 10/10 pass). C3 security-controls 98, core 215, pay 154, crm 10: 0 failed. C4 broker-comms 14, broker-medical 17, broker-docs 8, broker-docread 16, reports 100, payables 32, people 495: 0 real failures (talentx-assess:162 phone flaked once, passed alone; also flaky on the base build) |
| `claude/broker-green` | same commit as the final candidate |
| Deployed commit (`claude/quirky-wozniak-b7xkvr`) | same commit as the final candidate |
| Render deploy id and time | `dep-dcbnnpjrjlhs73c3k8b0`, commit 58e0daba1, triggered 03:39:18 UTC, live 03:39:56 UTC (8 December 2026) |
| Live checks | https://hr-payroll-demo-site-223y.onrender.com at 1440 and 390: start screen (three doors), `?tenant=zarqan` (Zarqan Demo Bank sign-in), `#/get-quote/motor`, `/health`, `/home`, `/property`: all open, no page errors; smoke OK (broker Home "8 renewals due in 15 days", the home seeds); routes OK (every broker route, 0 page errors) |

Runner reports: `claude/broker-ck-c1` (C1; the runner pushed over an
older branch name, see lessons), `claude/broker-c2`, `-c3`, `-c4`.

### Demo "do not" list

Nothing known to break. Avoid in front of the client: the items in 4.4
(they are polish, not failures). Mention that AI reading and the
assistant are rule-based demos ("our AI will be live").

---

## 5. What remains, in order

1. If anything in 4.5 is red: fix, gate, re-checkpoint the changed
   shards, push, redeploy (deploy word covers tonight only).
2. Refresh `docs/broker/DEMO-SCRIPT.md` against the deployed site:
   counts changed (87 policies in force, renewals 8/17/26), new home
   and property journeys, Sign out now returns to the start screen.
3. After the demo: the open findings in 4.4; Arabic (parked); a live AI
   service (owner: later); company contact roles (question 1).
4. Brochure: put the owner's contact details in and rebuild.

---

## 6. Lessons that cost time tonight

- Never block on one foreground command: the owner noticed a 30-minute
  stall. Every gate runs as a background script with a log; check the
  log at the 5-minute checks.
- Golden against the production (Sahra-default) build always fails; use
  the shard runner's bank build (section 2).
- Specs rewrite `docs/broker/look/*` screenshots; restore them, do not
  commit them.
- Split long checkpoints across Haiku runner sessions; it saves an hour.
- Merge batches in separate worktrees (`wt-m2`, `wt-m3`, `wt-m4`), each
  preview on its own port, so a running gate is never disturbed.
- Two new lines of business added in parallel conflict in every line
  list; keep both.
- A fixer's report can be wrong about what an earlier fix covered
  (FX14 found BK4 doubled the 2110 credit): re-check money with a test.
- Sub-sessions may push one more commit after reporting DONE (PL1,
  FX11): fetch and compare `HEAD..origin/claude/broker-<x>` before
  archiving.
- Read the whole test output; one summary line can hide failures.
- The quick unit gate missed `arabic-parity` (it is in the full suite
  only): it is now in `unit-gate.txt`. New words files need Arabic too.
- Runner names can clash with old branch names (`claude/broker-c1` was
  an older fixer's branch; the C1 runner force-pushed over it). The
  old work was already merged; the branch was restored. Give runners
  unique names (e.g. `ck-` prefix).
