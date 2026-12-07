STATUS: DONE

# QX1: quotations and Bind and issue fixes (broker edition)

Base: `claude/broker-int` (no newer commits when checked before the
final run). Branch: `claude/broker-qx1`. No sub-agents, no pull
request, no deploy. Golden files untouched.

## What changed

1. **Issue policy number, account handler** (`crm/Issue.tsx`,
   `crm/words-broker.ts`). The CRM lets only a manager or the owner of
   an opportunity change it, so the handler's click was refused with no
   word. The reducer rule is unchanged (nothing weakened). The button
   is now disabled, with a visible line: "Only <owner>, who owns this
   opportunity, or a manager can issue the policy number."
2. **Quotation store** (`broker-quotes/state.ts`). On this base the
   store was already kept in sessionStorage with the rest of the story
   and survived a reload and a sign-out (checked in a browser). The
   real fault was numbering: only "Save draft" advanced the counter, so
   a quote issued straight from the builder left it at 1 and the next
   quote took `bq-0001` again, replacing the first. `nextAfter` now
   moves the counter past any new `bq-NNNN` on every put. Tests:
   `tests/unit/broker-quotes-kept.test.ts` (round trip, numbering).
3. **Issued page** (`Picked.tsx`, `Detail.tsx`, `Builder.tsx`,
   `Results.tsx`, `words.ts`, `bq.module.css`): "Recommended" word on
   the recommended option; an older version reads "Replaced by version
   N" instead of the newer version's status; a v2 draft for a prospect
   keeps "A new prospect" and the name box filled; a medical quotation
   lists the people (relation, age band) and each plan's annual limit,
   network, outpatient co-pay and deductible; the fourth "Add to the
   quotation" reads "Up to three options"; after sharing: "Shared with
   the client on <date>; waiting for their answer."
4. **Placed with** (`crm/Issue.tsx`): only insurers whose `lines`
   include the opportunity's line (motor or medical). **Pipeline
   toast** (`crm/Pipeline.tsx`, `words-pipeline.ts`): a move by a seat
   that is neither the owner nor a manager is not sent, and the toast
   says "<name> was not moved. Only <owner>, who owns it, or a manager
   can move it." (Arabic added).
5. **Sign in as George** (`shell/SignIn.tsx`): a staff sign-in while the
   address is a `#/client` page sets the address to Home.

New spec `e2e/broker-qx1.spec.ts` (listed in `e2e/shards.d/broker-qx1.json`,
broker shard): reload keeps the quote and numbering, up to three, waiting
line, v2 name, v1 replaced, medical terms, Placed with, issue button, and
the George sign-in landing.

## Checks (real exit codes)

- `pnpm -r typecheck`: 0
- `rm -rf apps/web/e2e-progress; pnpm lines`: 0
- Unit (31 files, 375 tests, incl. module-state, arabic-audit, crm-*,
  broker-quotes*, persist*, sign-in-*): pass, 0
- broker-quotes, broker-links, broker-qx1 specs, desktop and phone,
  against my server: 96 passed, 0
- crm shard with `E2E_COMPANY=broker`: exit 1 (3 failed, 7 passed). The
  failures are `crm.spec.ts` "sales walk" and `crm-broker-issue.spec.ts`
  "the bank never shows the page or the broker stages" (desktop and
  phone). Both specs assert the default (bank) company, so they cannot
  pass on a broker-built server; not caused by this work.
- crm shard on the default company (no `E2E_COMPANY`): passed, exit 0
  (10 passed, 2 skipped).
- Broker shard `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker`
  (my server stopped first): passed, exit 0.
- Golden shard `node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE:
  passed, exit 0. `apps/web/e2e/golden` untouched; bank figures
  unchanged.
- `e2e-shard.mjs verify` was started once and hung past two minutes, so
  I stopped it; the new spec is listed in `e2e/shards.d/broker-qx1.json`
  like the other broker specs. Not re-run.

## Left open

- Item 1 is "disable with a reason", not "allow": the seeded
  opportunities are owned by people who are not on any seat, so the
  handler cannot issue them. A manager or gm can. Allowing it means a
  CRM rule change, which I did not make.
- The pipeline toast refuses silently-refused moves for non-owners; a
  manager's move that the CRM still refuses for another reason would
  still show "moved".
