STATUS: DONE

# CM1: commission pages fixer (broker edition)

Branch `claude/broker-cm1` (from `claude/broker-int`; merged again before
the final checks, already up to date). No sub-agents, no pull request, no
deploy. No commission, premium or VAT figure changed: received AED
12,315.18, expected 12,304.38, splits 11,611.38, VAT 620.22 (pinned in
`tests/unit/broker-cm1.test.ts`). The bank and `e2e/golden` are untouched.

## The six items: before and after

1. **Step that fits each line.** Before: four buttons on every line
   (BO1 had only swapped "ask to pay" for "refund" when overpaid). After:
   one pure rule, `stepPlan` in `src/broker-commission/steps.ts`
   (unit-tested), with a plain "why" shown on the line.
   - short or left off: ask the insurer to pay, accept their figure,
     hold, dispute ("The insurer paid less than we expected." / "The
     insurer left this line off its statement.");
   - overpaid: refund or carry forward, accept, hold ("The insurer paid
     more than we expected.");
   - policy we do not hold (Hayat, 703.80): refund, find the policy (new
     step "Find the policy (mark as ours after checking)", kind `own`),
     hold;
   - clawback that differs: dispute, accept, hold (never "ask to pay").
2. **Plurals.** Before "1 lines need a step" was already fixed on the
   statement page by BO1, but "N lines to look at across N statements",
   "N mismatches to resolve" (Homes, waiting list) and the
   explanation counts still said "1 lines" / "1 mismatches". After: all
   in `counts.ts` on the shared `plural` helper (`time/words`);
   "1 line needs a step before sign-off.", "1 line to look at across 1
   statement.", "1 mismatch to resolve".
3. **Najma 13 vs 14.** Both pages now call one function, `lineCount`
   (lines the insurer listed plus lines we expected and it left off).
   Najma is 14 in the list and in the detail (12 matched + 2 to
   resolve); the right figure is 14 because the missing line is one we
   must act on. Test pins 14, and 12 matched, 2 exceptions.
4. **Splits gap.** Before: nothing said why 11,611.38 is below the
   commission. After: one sentence above the tie table, computed by
   `splitGap`: "The shares are lower than the commission received by AED
   703.80 because AED 703.80 was paid on a policy that is not in our
   book, and nobody is paid from it." (Any other remainder would be
   named; it is nil today. Against the expected figure the 693.00 is
   703.80 less the 10.80 difference on the overview.) Amounts are Money
   components, so Hide amounts masks them.
5. **Who signs off.** Followed BROKER.md: the principal broker (gm)
   signs off; finance officer and accountant prepare and can mark
   lines and mark commission as received. `maySign` is now gm only;
   the button, its disabled reason and the Home notice agree:
   - button: shown only to gm; disabled until lines have a step, with
     "N line(s) need a step first." beside it (`signRule`, tested);
   - Home (back-office seat): "... ready for the principal broker to
     sign off"; gm still reads "ready to sign off"; the notice already
     said "before the principal broker signs off".
   **The demo script part 10 must say the principal broker signs off**
   (it has George do it); that file lives on broker-d2, not edited here.
6. **Read-only seat.** No Sign off button, and a short reason in its
   place: "Only the principal broker signs off a statement." (same
   reason for finance officer, accountant and read-only seats).

## Existing tests changed (required by the new rules, none weakened)

- `broker-commission-render.test.tsx`: `maySign(finance_officer)` was
  true, now false; added `maySign(gm)` true (item 5).
- `broker-bo1.test.ts`: "a short payment offers to ask the insurer to
  pay" now excludes clawback lines (item 1 says a clawback never offers
  it). The overpaid assertions are unchanged.
- `e2e/broker-commission.spec.ts`: the resolve-then-sign test signs in as
  Yousef (principal broker) instead of George; new test: George sees no
  Sign off button, sees the reason, and can still take a step. Nothing
  skipped or deleted.

## Files

New: `steps.ts`, `counts.ts`, `tests/unit/broker-cm1.test.ts`. Edited:
`access.ts`, `model.ts`, `StatementPage.tsx`, `Statements.tsx`,
`Splits.tsx`, `waiting.ts`, `explain.ts`, `words.ts`, module css,
`home/broker/inbox.ts`, `home/broker/groups.tsx`. BO1 commission
journals and the "commission received" step are kept as they were.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0.
- `pnpm lines`: exit 0 ("line length ok (max 80)").
- Unit: all `broker*` and `home-broker*` files, 47 files, 757 tests,
  pass; module-state, arabic-audit, arabic-surfaces, style-rules,
  rtl-css, crm-removal, boundaries, kernel-registry,
  broker-p1-consistency: pass (arabic-audit failed once on a hard-coded
  ", and" in the splits sentence; moved to words and re-run, pass).
- `e2e/broker-commission.spec.ts` against my server (port 4522): 18
  passed (desktop and phone).
- Bank-build `node scripts/e2e-shard.mjs ledger`: exit 0, 51 passed, 5
  skipped (skips are the shard's own, none added).
- `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker`: exit 0, 153
  passed, 1 skipped.
- `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE): exit 0, 2 passed.

## Look

`docs/broker/look/cm1/` (1440x900 and 390x844, scale 1): overview,
statements, Najma, Hayat, splits, VAT as the principal broker (Yousef),
and Najma and Hayat as George (reason in place of the button). Looked at
by eye: the step buttons wrap cleanly on phone, the reason reads under
the status, the splits sentence reads in two lines.

## Open

- Demo script part 10 (broker-d2) still says George signs off.
- The gap sentence on splits explains the gap to commission received
  (703.80); the 693.00 against expected is explained in this report, not
  on the page.
