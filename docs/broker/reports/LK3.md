STATUS: DONE

# LK3: phone labels and unique household names

Branch `claude/broker-lk3` from `claude/broker-int` (merged again before
the final checks, after BO1 landed). No sub-agents, no pull request.

## What changed

| Item | Before | After |
|---|---|---|
| 1. `#/broker-group-medical` at 390 | bare `73`, `4`, `98` | each figure carries a small label above it: Members, Annual premium, Cover ends, Changes this month, Dates to act on |
| 2. `#/broker-fleets` at 390 | bare `3 3` then premium | Vehicles, Motor policies, Motor premium (the shared list already labelled phone cells in the same way for these rows) |
| 3. `#/broker-commissions/statements` at 390 | three unlabelled amounts | Expected, Received, Difference above each amount (list markup only; BO1's ledger/steps untouched) |
| 4. Duplicate households | two "Khoury household", two "Mansoor household" | repeat names get a fictional area: e.g. "Barakat household (Al Majaz)", "Darwish household (Jumeirah)". Ids, premiums, commission figures unchanged (no random draw added) |

1440 px layouts are unchanged: the label is `display: none` above 760 px,
where the column header already names the figure.

Files: `apps/web/src/broker-shell/PhoneLabel.tsx` and `.module.css` (new);
`broker-group-medical/GroupMedicalView.tsx`, `broker-fleets/FleetsView.tsx`,
`broker-commission/Statements.tsx` (wrap figures);
`packages/demo-data/src/broker/clients.ts` (`householdName`).

Pattern note: `#/broker/clients` at 390 has no figure labels either (it
shows tags inside the text), so a small label above each value, which
the shared list styles already use for other phone cells, was the pattern
used.

## Tests added

- `packages/demo-data/tests/broker-unique-names.test.ts`: client display
  names unique; household names unique; no household name equals a client
  name; `householdName` repeat rule.
- `apps/web/tests/unit/broker-phone-labels.test.tsx`: label renders before
  the value; hidden above 760 px, shown on phones; each of the three lists
  wraps its figures with the label words.
- No demo-data figure pin broke.

## Checks (real exit codes, on the merged tree)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 (max 80) |
| demo-data vitest | exit 0, 95 files, 941 tests |
| web unit: module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, broker-p1-consistency, broker-fleets, broker-group-medical(-view), broker-commission(-render), broker-phone-labels | exit 0, 13 files, 191 tests |
| e2e broker-fleets, broker-group-medical, broker-commission (own server, port 4513) | exit 0, 48 passed |
| broker shard | exit 0, 153 passed, 1 skipped |
| golden shard (no GOLDEN_WRITE) | exit 0, 2 passed: the bank did not change |

An earlier run on the pre-merge tree failed one commission spec
assertion (12,332.68 against 12,315.18); that is the Q1/BO1 figure the
spec on broker-int already expects, and it passes after the merge.

## Screenshots

`docs/broker/look/lk3/`: the three pages at 1440 and 390 (first screen,
deviceScaleFactor 1), each looked at by eye. At 390 the labels read well;
in group medical the right-aligned labels wrap tidily over two lines.

## Open

- Other broker lists with end-aligned numbers at phone width may still
  want labels; only the three named were changed.

## Follow-up: fleets spec flake

`broker-fleets.spec.ts` "starts a renewal in one step" matched 18
list rows when it ran before navigation finished. It now waits for the
fleet page URL first; the checks are unchanged. Ran 3 times in a row:
10 passed each time.
