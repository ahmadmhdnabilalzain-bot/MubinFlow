STATUS: DONE

# BK2: commission into pay, and producer performance

Branch `claude/broker-bk2`, from `claude/broker-int`, merged again with
`origin/claude/broker-int` (ad727f410) before the last checks; the merge
was clean. No sub-agents, no pull request, no deploy.

The owner's aim: the broker runs HR and payroll in the same system as
sales and finance, so the producers' commission flows into pay without
re-typing. It does.

## What was built

1. **Commission on the October pay run** (broker company only).
   - HR (or the principal broker) opens Pay run, Review. A card reads
     "Commission from October statements: 5 people, AED 7,547.44" with
     one row per person (name, split amount, "Why this figure", "Their
     split lines" linking to that payee's split page) and the button
     "Add to this pay run". Once added: the button becomes "Undo", the
     card says who added it and when, and a toast offers Undo too.
   - Added, the run's gross and net each go up by exactly 7,547.44
     (net 936,803.51 to 944,350.95), the five people's rows and their
     "How this is worked out" explanations carry a Commission step (the
     sum checks still hold), deductions do not move.
   - The payslip (People, the person, payslip) shows a "Commission on
     this payslip" card: the Commission line, Why this figure, split
     lines, and "Net pay with commission" (Saeed Al Ketbi: 2,363.64 on
     11,750.00 gives 14,113.64).
   - The split amounts are the pinned ones: PR-01 2,363.64, PR-02
     1,830.50, PR-03 1,611.59, AH-01 814.00, AH-02 927.71, total
     7,547.44. Nothing in the commission or split figures changed.
   - People: five different roster people (not the sign-in map in
     `broker-links/text.ts`, which gives two slots to one person):
     PR-01 Saeed Al Ketbi (emp-008), PR-02 Mouza Al Dhaheri (emp-010),
     PR-03 Nadia Siddiqui (emp-007), AH-01 Fatima Al Zaabi (emp-013),
     AH-02 Sheikha Al Nuaimi (emp-015). Mapping: `SLOT_PERSON` in
     `src/broker-paycom/model.ts`.
2. **Producer performance** (`#/broker-performance`, Reports, Insights
   group, "Producer performance"; principal broker and sales team
   manager; others and the bank are refused). Per producer and handler:
   premium written this month and this year, policies sold, renewals
   kept (this month and this year each), commission earned (the split)
   and commission paid (what HR added to the pay run), against a
   target, with the app's own bar chart (ink bars reached their month
   target). Targets are fictional and seeded in
   `packages/demo-data/src/broker/targets.ts` (broker content). A
   producer is counted on policies they placed, a handler on policies
   they service; premium is net of VAT. Hide amounts masks every figure
   including the target text. The principal broker's rows open the
   payee's split page.

## Which existing mechanism the commission uses (and why)

I read the three candidates:

- `payfx` (decisions the next pay run carries: claims, corrections,
  loans, fines). It routes to the run month or the next by a cut-off day
  and its screens say so ("Kept in the run by the cut-off day"), which
  is the wrong story for commission, and its payslip note is for next
  month's slip.
- `otherpay` (Other payments): explicitly "Not a payroll", never moves
  the month's totals. Not what the owner wants.
- `payelements` (recurring elements): off by default and not tied to
  statements.

The pay run's own detail is rebuilt from state in one place,
`demo/useRunDetail.ts`, which already folds in salary holds and part
payments. Commission joins there, through one pure function
(`broker-paycom/run.ts applyCommission`). The engine has no commission
input ("bonuses, commissions and benefits in kind: no input" is in its
not-computed list), so the line is a plain earning: gross and net up by
the share, deductions unchanged. No parallel pay path: every page that
reads the run (Review, Fix, Sign, Pay, Home, Reports) reads the same
hook.

## The ledger: replaced, not doubled

BO1 already journals the producer and handler shares as cost when an
insurer's statement is in: Dr 6420 agent fees, Cr 2020 accrued expenses
(`broker-commission/postings.ts`). That stays the ONE cost posting.
When HR adds the commission to the run, a new journal
`broker:paycom:2026-10` (source "Producer share of commission", in
`broker-paycom/postings.ts`) CLEARS the accrual and moves it to what the
pay file owes the people:

    Dr 2020 accrued expenses            7,547.44
    Cr 2110 salaries payable, pay file  7,547.44

So the expense on 6420 is the same with or without the pay run step
(tested), 2020 falls by 7,547.44 and 2110 rises by the same. Undo removes
the journal and the accrual stands again. The payroll journal the pay run
already makes (salary cost) is not touched. The hook returns nothing
unless the tenant is a broker and commission has been added.

## The bank did not move

- Gating: the state key defaults to "nothing added"; `applyCommission`
  returns the SAME object until commission is added (tested: `toBe`),
  the card renders nothing and its code is a lazy chunk never fetched
  outside a broker company, the payslip note renders nothing, the ledger
  hook returns `[]` for any non-broker tenant, the area and page exist
  for the broker sector only.
- Bank headline figures asserted in the new unit test: net 933,730.94,
  gross 938,680.94.
- The golden shard passed without GOLDEN_WRITE; `apps/web/e2e/golden`
  untouched. No existing test was edited, skipped or removed.

## Files

New `apps/web/src/broker-paycom/` (module `broker-paycom`: `module.ts`,
`module.ui.tsx`, `kernel.expect.ts`, `state.ts`, `model.ts`, `run.ts`,
`postings.ts`, `audit.ts`, `access.ts`, `areas.ts`, `explain.ts`,
`words.ts`, `CommissionCard.tsx`, `CardBody.tsx`, `SlipNote.tsx`,
`Performance.tsx`, `View.tsx`, `broker-paycom.module.css`), new
`packages/demo-data/src/broker/targets.ts`. Small shared edits, all
gated or additive: `demo/useRunDetail.ts` (one memo), `payrun/
ReviewStep.tsx` (the card), `people/Payslip.tsx` (the note),
`nav/registry.ts` and `nav/broker-places.ts` (route and place),
`broker-commission/source.ts` and `demo-data/src/broker-commission.ts`
(re-export of the targets, no new boundary entry),
`e2e/shards.d/broker-paycom.json` (the spec's shard). New state key
`brokerPayCom` and reducers `bpc-add`, `bpc-undo` are in the module's
`kernel.expect.ts`; audit lines name who and how many people, never an
amount.

## Tests added

- `tests/unit/broker-bk2.test.ts` (17): split to pay line per person
  (five different people, pinned amounts, equal to the split page),
  total 7,547.44, run totals move by exactly that and deductions do not,
  other people's rows are untouched, the working still adds up, the
  bank's run is the same object and its headline is unchanged, reducer
  (once, undo, empty), audit has no amount, ledger posts the cost once
  (6420 unchanged, 2020 down and 2110 up by 7,547.44), the journal
  balances, undo removes it, no commission journal for the bank,
  performance rows (earned equals the split, month never above year,
  paid is what pay took), attainment.
- `e2e/broker-paycom.spec.ts` (7 specs, desktop and phone): HR adds
  commission, the run's net moves, a producer's payslip shows the line,
  a person with none shows none, undo restores the run; the principal
  broker and the sales team manager read the performance page with no
  sideways scroll; Hide amounts masks it; a producer seat and HR are
  refused it; the bank's pay run has no card and no page.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | 0 (also after the final merge) |
| `pnpm lines` | 0, "line length ok (max 80)" |
| demo-data vitest (`packages/demo-data`, I added `targets.ts`) | 0 |
| unit batch A: all `tests/unit/broker-*`, `pay-*`, `payfx*`, `payslip*`, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, boundaries, kernel-registry, `tenant-*` (86 files) | first run: 1 failed, arabic-audit (11 words in my `.tsx` screens); fixed by moving them to `words.ts`; arabic-audit, arabic-surfaces and my test then pass; the other 85 files passed (1182 tests) |
| unit batch B: 37 files that read the pay run (flow-render, runflow-rules, server-parity*, paycorr-*, issued-run-rules, runkey*, bankchan-*, payroll-extras, sec4-money-mask, salary-file-hidden, tenant-workforce, boundaries, kernel-registry, module-state, arabic-*, and my test) | exit 0, 415 passed |
| after the last merge: bk2, kernel-registry, module-state, boundaries, arabic-audit | 62 passed |
| `e2e/broker-paycom.spec.ts` + `e2e/broker-commission.spec.ts` against my server | 32 passed (also the earlier "reads every page" spec, now green) |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | passed, 153 passed, 1 skipped, exit 0 |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | passed, 2 passed, exit 0 |
| `node scripts/e2e-shard.mjs pay` (bank) | passed, 154 passed, 18 skipped, exit 0 |
| `node scripts/e2e-shard.mjs pay-extras` | passed, 18 passed, exit 0 |
| `node scripts/e2e-shard.mjs verify` | my spec is in a shard; two other sessions' specs are not: `broker-medical-steps`, `broker-fleet-endorse` (not mine, not touched) |

Screenshots (1440x900 and 390x844, scale 1, each looked at): 
`docs/broker/look/bk2/` payrun-card, payslip-line, performance, desktop
and phone. No sideways scroll on any of them.

## Decisions and things left open

- The salary file (the file the bank receives) is built by the package
  from the company records and is NOT changed by the added commission in
  this demo: the run's gross, net, people rows and explanations move, the
  file lines do not. The card says "Demo: ... Nothing is paid or sent
  from here." Rebuilding the file text and its line count with a
  variable-pay line is the next step if the presenter wants the file to
  tie to the run.
- The payslip shows commission as its own card below the payslip, with
  net pay with commission, not as a row inside the Earnings list: the
  payslip's own working (traces, PDF) belongs to the package and has no
  commission line. The PDF/print of the payslip does not carry it.
- Pension on commission is not worked out (said in Why this figure).
  UAE nationals' pension stays "not computed" as everywhere else.
- Commission is added once for the month as it stood (a snapshot in the
  state), so a later change to a statement does not move a run that
  already carries it. Undo then add again takes the new figures. Undo is
  allowed until the October file is issued (then the card says so).
- Sign-in for a "producer's payslip": the employee seat signs in as a
  different person (emp-017), so the demo opens the producer's payslip
  from HR (People, the person, payslip).
- Arabic is parked: the new `ar` label is the English text.

## What the presenter clicks (about three minutes)

1. Sign in as HR (Maryam Al Qassimi). Pay, Pay run. Say: October's net
   pay is AED 936,803.51 and nothing about sales is in it yet.
2. Scroll to "Commission from October statements: 5 people, AED
   7,547.44". Open "Why this figure" on Saeed Al Ketbi (AED 2,363.64):
   each policy line and its share. Press "Their split lines": the same
   lines on the producer commission page. Go back.
3. Press "Add to this pay run". The toast says nothing was paid (Demo);
   the run's net pay becomes AED 944,350.95, exactly 7,547.44 more.
4. People, Saeed Al Ketbi, October payslip: "Commission on this payslip",
   AED 2,363.64, net pay with commission AED 14,113.64. No re-typing: the
   figure came from the insurers' statements.
5. Sign in as the principal broker (Yousef Al Hammadi). Insurance,
   Reports, "Producer performance": premium written this month AED
   305,214.00, the bars against each target, sold and renewals kept,
   commission earned, and commission paid (now filled, because pay took
   it).
6. Same page as the sales team manager (Noura Al Kaabi): the manager
   reads it too.
7. Ledger (principal broker or the back office): the journal "Producer
   share of commission" for the pay run clears the accrual (2020 to 2110)
   and the cost on agent fees is booked once, from the statements.
8. Back as HR: press "Undo" on the card; the run returns to AED
   936,803.51 and the journal disappears. Say: it was a demo step, and
   every step has an undo.
