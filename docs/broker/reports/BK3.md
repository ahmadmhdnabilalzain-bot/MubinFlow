STATUS: DONE

# BK3: the salary file follows the commission

Branch `claude/broker-bk3`, from `claude/broker-int` (682733fc; fetched
again before the last checks, already up to date, nothing to merge). No
sub-agents, no pull request, no deploy. Only `claude/broker-bk3` pushed.

BK2 left one gap: after "Add to this pay run" the run's gross and net
moved but the salary file (the file the bank receives, a Demo here) did
not. It does now.

## What changed

The salary file is read from `RunDetail.file` (text, readable lines,
people, total, line count, file register). That object is built in one
place, `demo/useRunDetail.ts`, which already calls
`broker-paycom/run.ts applyCommission`. So the file is added to the same
function, not a second path:

- `apps/web/src/broker-paycom/file.ts` (new, pure, whole fils):
  `commissionFile(file, people, lines)`. Each person's commission is laid
  on THEIR OWN salary (EDR) line as variable pay, the control (SCR) line's
  total moves by what was laid, and the readable records, file total and
  register follow. The line count, line order and every other line are
  untouched. A person who is not in the file (held out, no account) gets
  nothing in it, as their net pay is not in the file either. Returns the
  same object when nothing is laid.
- `broker-paycom/run.ts`: `applyCommission` now also returns the file and
  register (it still returns the input object, unchanged, when no
  commission is added).
- `broker-paycom/headline.ts` (new): the Sign, Check, Fix and Pay pages
  read `data.headline()` (net, gross, employer cost, file total), which
  BK2 had not moved. `withCommission(data, added)` lays the commission on
  the headline the way a salary hold or a split is laid (payfx/hold.ts).
  It returns the same `data` object while nothing is added. Wired in one
  line in `demo/state.tsx`. The file total uses the same rule as
  `file.ts` (people in the file only); a unit test asserts the two agree.
- `broker-paycom/CardBody.tsx`, `words.ts`: once added, the card says the
  Demo salary file carries each person's commission on their own line
  (the file word comes through `say.ts`, so it reads right per company).
- Tests: `tests/unit/broker-bk3.test.ts` (10), and a new spec in
  `e2e/broker-paycom.spec.ts` (desktop and phone, ledger shard).

Nothing in `packages/engine` or any shared package changed.

## One figure to read carefully

The brief says the file total should equal the run's net (944,350.95).
It cannot, and it never could, for this company: one person (emp-023,
net 25,400.00) is held out of the file because the account number fails
its check digits. The run's net is for 31 people; the file pays 30.
What now holds, and is tested:

    file total after commission  918,950.95  (was 911,403.51, +7,547.44)
    held out of the file          25,400.00
    run net after commission     944,350.95  (= file + held out)

So the file moved by exactly the commission (all five people are in the
file), and file plus held-out equals the run's net. I did not change the
held-out person or the IBAN check to force the two to match; that would
hide a real finding.

## The five lines (Demo data)

Variable pay on the person's EDR line, and the readable total:

| Person | Commission | Line total |
|---|---|---|
| Saeed Al Ketbi (PR-01, line 15) | 2,363.64 | 14,113.64 |
| Mouza Al Dhaheri (PR-02) | 1,830.50 | 9,880.50 |
| Nadia Siddiqui (PR-03) | 1,611.59 | 6,611.59 |
| Fatima Al Zaabi (AH-01) | 814.00 | see unit test |
| Sheikha Al Nuaimi (AH-02) | 927.71 | see unit test |

Control line: 911403.51 becomes 918950.95. Lines: 61 before and after.

## Undo

Undo clears `brokerPayCom.added`; `applyCommission` and `withCommission`
then return the input objects, so the file text, total, headline and run
are the ones the package built (tested with `toBe`, and by the Pay step
spec: 911,403.51 again).

## How the bank is proven unchanged

- Gating: `state.brokerPayCom.added` defaults to null, and for the bank
  it is never set (the card, page and area are broker-only). With null or
  an empty list, `applyCommission` returns the SAME `RunDetail` object
  and `withCommission` returns the SAME `DemoData` object, so every
  function touched returns what it returned before.
- Unit test (`broker-bk3.test.ts`, "the bank's salary file does not
  move"): with the bank's tenant, `applyCommission(d, null)` and
  `applyCommission(d, [])` are `toBe(d)`, the file text is the same
  string, its control line is `SCR,...,908430.94`, it has the same 62
  entries, file total 908,430.94, run headline net 933,730.94 and gross
  938,680.94, and `withCommission(data, null)` is `toBe(data)` with the
  same headline figures.
- Golden shard passed without GOLDEN_WRITE (below); `e2e/golden` is
  untouched. No existing test was edited, skipped or removed.
- Module boundary: the only new core import is `demo/state.tsx` to
  `broker-paycom/headline` (the same shape as `useRunDetail` to
  `broker-paycom/run`); the module-boundary, boundaries and
  kernel-registry tests pass.

## Left as it was (not a path the pay run reads)

- The API mock (`api/mock/handlers-sif.ts`) and the Intelligence WPS
  checker (`intel/pay/wps/model.ts`) build or read a file from the
  company records, not from the run's detail, so they do not carry the
  commission. They are not the Pay step's file.
- The ledger: BK2's journal (Dr 2020 / Cr 2110 7,547.44) is unchanged.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm lines` | 0, "line length ok (max 80)" |
| `pnpm -r typecheck` | 0 |
| unit batch (broker-*, pay-*, payfx*, payslip*, module-boundary, module-state, kernel-registry, boundaries, arabic-audit, arabic-surfaces, style-rules, crm-removal, tenant-*, server-parity*, bankchan-*, with `broker-bk3`) | 0, 113 files, 1,475 passed, 1 skipped. First two runs failed `tenant-inline` and `tenant-say` on my own words file; fixed by saying the file word through `say.ts` inside a function |
| `E2E_PORT=4481 ... golden` (no GOLDEN_WRITE) | 0, 2 passed |
| `E2E_PORT=4484 ... ledger` | 0, 67 passed, 5 skipped (includes the new spec) |
| `E2E_PORT=4486 ... pay` | 0, 154 passed, 18 skipped |
| `E2E_COMPANY=broker E2E_PORT=4482 ... broker` | first run: exit 1, hit the default 15-minute limit (228 passed, 34 not run, no failure) on this slow machine; rerun with `--timeout=45`: 0, 261 passed, 1 skipped |

The merge of `origin/claude/broker-int` was a no-op (already up to date).

## What the presenter clicks (about two minutes)

1. Sign in as HR (Maryam Al Qassimi). Pay, Pay run. Net pay is AED
   936,803.51; scroll to "Commission from October statements".
2. Press "Add to this pay run". The card now says the Demo salary file
   carries each person's commission on their own line; net pay is AED
   944,350.95.
3. Open the Pay step (Pay, then "File"). The file total reads AED
   918,950.95 for 30 people (it was 911,403.51). Find Saeed Al Ketbi's
   line: variable pay AED 6,363.64, total AED 14,113.64 (his payslip says
   the same). Say: one person is held out for a mistyped account number,
   AED 25,400.00; 918,950.95 plus 25,400.00 is the run's 944,350.95.
4. "Show the file as the payroll bank receives it": Saeed's EDR line
   (`...,7750.00,6363.64,0`) and the control line `918950.95`.
5. Sign off step: the figure there is the same file total.
6. Back on Review, press "Undo": file total 911,403.51 again. Say: it is
   a Demo; nothing is paid or sent from here.

Screenshots (1440x900 and 390x844, scale 1, each looked at): 
`docs/broker/look/bk3/` `pay-file-*`, `pay-file-line-*` (the lines with
Saeed's), `pay-file-text-*` (the file text). No sideways scroll.

## Asked after the brief, not done here

The controller session sent a request (not from the user) to widen BK3:
every page reading the same run (Home, Check, Sign-off, Reconciliation,
variance and trend), masking the commission reason lines under Hide
amounts, the HR link to split lines, commission in the payslip and
person-page net, and renaming "Commission paid" on Producer performance.
That is a larger change than this brief and was left for the user to
confirm; the headline wrapper here already moves Home, Check, Sign-off
and Pay totals.
