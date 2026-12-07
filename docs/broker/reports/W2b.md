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

## After the controller's message: merged claude/broker-x1

X1 holds the canonical fix for the duplicate `broker` section. I merged
origin/claude/broker-x1 and, where it conflicted with my section fix,
took X1's version (broker-shell owns the section and its refusal page;
broker-compliance pages via `pages.tsx`; my compliance and shell edits
are gone). Kept from my work: renewals as a shell page, the bell and
To-do, the links, the spec changes, and the same pages.tsx move for
W12b quotations (X1 did not do quotations; without it
`#/broker/quotes/new?renew=` is "This page is for HR").

## Checks (real results, final tree = X1 merged)

| Check | Result |
|---|---|
| `pnpm lines` | ok (max 80) |
| `tsc --noEmit` (apps/web) | exit 0, no errors (X1 fixed the premiums test) |
| vitest: kernel-registry, module-state, broker-renewals, broker-renewals-work, broker-clients, broker-compliance | 6 files, 85 tests passed |
| browser shard `broker`, desktop and phone | 37 passed, 1 skipped, 6 FAILED: all six are broker-compliance.spec (the three tab tests, desktop and phone). Renewals (incl. my new test), quotations and company specs all pass |
| golden shard, no GOLDEN_WRITE | passed, 2 passed; golden files untouched |

The six compliance failures are not from this branch: the page throws
`Cannot read properties of undefined (reading 'replace')` while drawing.
`ActivityTab.tsx:25` does `r.at.replace(...)`, and `rows.ts:37` builds
document rows with `at: d.uploadedOn`, which is undefined in the
current data (a field renamed in the data set). These are W11 / X1 files,
identical to X1's branch, so X1 should fix them. I did not touch them.
(Before the X1 merge, with my own section fix, the compliance spec passed.)

The one skip is the phone Hide-amounts case (top bar control is
desktop-only), as before.

## Left open for the controller

- broker-compliance activity tab crash (`uploadedOn` undefined, above):
  X1 / W11 to fix; six compliance browser tests fail until then.
- Phone Hide-amounts skip; nav placement under Pay (J1).
