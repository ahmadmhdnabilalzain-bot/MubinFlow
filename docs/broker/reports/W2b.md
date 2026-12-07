STATUS: DONE

# W2b: Renewals, finished (takes over from W2), branch claude/broker-w2b

## The crash, and its cause

Every renewals spec failed with "This page could not open". The page was
not the cause. `claude/broker-int` registers the route section `broker`
twice (broker-compliance and broker-shell), so the registry threw on
first use and **every broker page failed to draw**: the console said
`section "broker" is registered by both broker-compliance and
broker-shell`. After that was fixed, `#/broker/renewals` still showed
"This page is for HR": the hash resolves to the `broker` section, which
only knows pages added through `broker-<name>/pages.tsx`, and renewals
(and W12b quotations) still used their own `broker-<name>` section.

## What changed

- One owner for the `broker` section: broker-compliance keeps the claim
  (its unit test pins `sections: ["broker"]`, and I may not edit it);
  broker-shell no longer claims it, and still draws it. The shell now
  also gives the "not on for your company" refusal page (bank deep link).
  broker-compliance adds its page through `pages.tsx`.
- Renewals (`#/broker/renewals`) is a shell page (`pages.tsx`); its own
  section is gone. Area route: `broker/renewals`.
- Quotations (W12b, `#/broker/quotes`) got the same fix, because the
  renewal link opens it and its whole spec was failing. Pages, area route
  and links only; no behaviour changed.
- Links: each row opens the client `#/broker/clients/<id>`; the nested
  "Start renewal quotation" opens `#/broker/quotes/new?renew=<policy>`.
- Bell and To-do for the producer (seat `employee`): `work.ts`, one
  selector `waiting` (the page's `renewalsWaitingFor`) feeds both. To-do:
  one row per renewal waiting (15, 30, 45 days, lapsed; not the 46 to 90
  day band). Bell: the urgent rows only (15 days to go, lapsed). Titles
  hold the client and policy number, never an amount. Other seats get
  nothing. Registered as `broker-renewals` in notes and tasks.
- The registry test lists every provider by id, so `broker-renewals` was
  added to the two lists the way other modules were added (as instructed
  for this task: tests/unit/kernel-registry.test.ts, two lines).
- Shared state names used (`reminder-45/30/15`, `renewal-quoted`,
  `accepted`, `paid`, `lapsed`), unchanged from W2.

## Tests

New: `tests/unit/broker-renewals-work.test.ts` (4: the producer has work,
never the "later" band, other seats none, stable unique ids, link
shapes). `e2e/broker-renewals.spec.ts` now signs in as the seat (the demo
shows a sign-in first), uses `#/broker/renewals`, and has a new test:
the row opens the client page, "Start renewal quotation" carries
`?renew=`, and the producer's To-do shows `Renewal: <client>`; the bank
refusal check now signs in as a bank seat so it checks something. No test
was weakened, skipped or deleted.

## Checks (real results, final tree)

| Check | Result |
|---|---|
| `pnpm lines` | ok (max 80) |
| `pnpm -r typecheck` | exit 1, one error not mine: tests/unit/broker-premiums.test.ts(126) compares `InvoiceStatus` with "cancelled" (W9b). Everything else compiles |
| vitest: kernel-registry, module-state, broker-renewals, broker-renewals-work, broker-client, broker-quotes*, broker-compliance | passed (125 of 126 before the last section change; the one failure, compliance `sections`, is fixed by the final tree and re-run: 5 files, passed) |
| vitest broker-clients.test.ts | 2 failing, NOT mine: it expects `part_paid` where the data now says `part-paid`, and a policy order; W1 / data states |
| browser shard `broker` (company, compliance, quotes, renewals; desktop and phone) | passed: 43 passed, 1 skipped |
| golden shard, no GOLDEN_WRITE | see the line at the end |

The one skip is the phone Hide-amounts case (top bar control is
desktop-only), as before.

## Left open for the controller

- `pnpm -r typecheck` fails on W9b's `broker-premiums.test.ts` and
  `broker-clients.test.ts` has 2 failures from the shared premium state
  names (`part_paid` vs `part-paid`). Not touched (not mine; tests).
- Design question: the `broker` section is owned by broker-compliance
  while broker-shell draws it. Cleaner is the shell owning it and the
  compliance test (`sections` toEqual ["broker"]) changing; I left that
  test alone.
- Phone Hide-amounts skip; nav placement under Pay (J1).
