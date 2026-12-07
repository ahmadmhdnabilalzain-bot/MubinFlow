STATUS: DONE

# F0b: broker data set

Branch `claude/broker-f0b` (from `origin/claude/broker-main`). Contract:
`docs/broker/DATA.md`.

## What I built

New folder `packages/demo-data/src/broker/` (no other source file
touched; nothing in `packages/tenant`, `apps/web/src/tenant` or the
workforce files; barrel `index.ts` untouched):
`types.ts` (pushed first), `dates.ts`, `util.ts`, `reference.ts`,
`rating.ts`, `rating-calc.ts`, `clients.ts`, `vehicles.ts`,
`members.ts`, `policies.ts`, `pipeline.ts`, `claims.ts`, `premiums.ts`,
`commissions.ts`, `messages.ts`, `documents.ts`, `book.ts`,
`selectors.ts`. Tests: `packages/demo-data/tests/broker-data.test.ts`
(26 tests: counts, totals, determinism, purity, 80-column lines,
VAT, pro-rata, instalments, splits, reconciliation, selectors).

Import path: `@payroll/demo-data/broker/<file>`. The package's existing
`"./*": "./src/*.ts"` export already resolves it (checked from
`apps/web`), so `package.json` is unchanged; this is the same mechanism
that exports `insurer-commission`.

Data (all fictional, every company name has "Demo"): 6 insurers (1
takaful), 3 TPAs, 3 networks with 18 facilities in Dubai, Abu Dhabi and
Sharjah; 120 clients (15 companies, 105 people in 25 households),
402 consent records; 90 vehicles with fleets of 20 and 12; 294 group
members in six companies (16 joiners, 11 leavers, 2 newborns this
month); 117 policies (82 live, 8 lapsed, 5 cancelled, 22 prior terms),
renewals at exactly 45, 30 and 15 days; 32 endorsements; 42
opportunities in six stages with 22 quotes; 32 claims; 132 invoices,
payments, 6 instalment plans, 15 simulated payment links, 6 clients
past due; 132 expected commissions and six October statements with four
planted mismatches; 605 messages (including a quote shared and accepted
in WhatsApp); 409 sample documents (metadata); rating facts for the
quotation builder (5 motor tables, 15 medical plans).

Selectors: `clientProfile`, `renewalsDue`, `lapsedPolicies`,
`crossSellGaps`, `pastDueByClient`, `clientBalance`,
`reconcileStatement`, `reconcileAll`, `bookOfBusiness`,
`latestConsents`.

## Decisions

- Types changed after the first push (additive, same commit series):
  `ExpectedCommission` gained `policyNo`, `kind`, `endorsementId?`;
  `StatementLine` gained `endorsementId?` (several endorsement lines can
  share one policy, so a policy number alone is not a key).
- Past due is worked out (`pastDueByClient`), never stored.
- Policy `premiumFils` is net at inception; endorsements and the broker
  fee are separate invoices; prior terms have no invoice or commission.
- Group premium is the census at the start of the month; this month's
  joiners, newborns and leavers are endorsements with pro-rata amounts.
- `buildBrokerBook()` holds no module-level state, so it needs no entry
  in `module-state.test.ts`. It is not a barrel export.
- No sub-agents were used (BROKER.md: none).
- The package's `purity.test.ts` only scans `src/*.ts`; my own test scans
  `src/broker/` for `Date`, `Math.random`, `process`, `node:`.
- Medical VAT is shown at 5% like motor, as a sample; no VAT rule is
  claimed.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0.
- `pnpm lines` (after `rm -rf apps/web/e2e-progress`): exit 0, "line
  length ok (max 80)".
- `packages/demo-data` unit tests, whole package: 80 files, 848 tests
  passed (includes `barrel-frozen`, `purity`); broker file: 26 passed.
- Golden shard (`E2E_PORT=4391 node scripts/e2e-shard.mjs golden`, no
  GOLDEN_WRITE): exit 0, 2 passed in 652 s, golden files untouched.
- Browser specs: none (a data package; no page added).

## Follow-up round (controller's three requests)

1. Motor claim data (BROKER-PLAN W13 and W14): terms per comprehensive
   policy, garage lists and follow-up targets per insurer, 25 motor
   claims over the three routes, police facts, photos, documents,
   milestones, inbox replies with references (3 unmatched), two claims
   past target. Details in DATA.md "Motor claims".
2. States renamed to exactly BROKER-STATES.md (policy, quote, premium,
   motor and medical claim, renewal, endorsement, commission, app
   invite); selectors, tests and DATA.md updated; old names removed.
   Breaking changes for readers: `Policy.status` `live` now splits into
   `live` and `renewal-due` (use `IN_FORCE`); `Claim.garage` and
   `ClaimStatus` are gone; `RenewalDue.reminderStage` is now `state`;
   invoice statuses are hyphenated; `Claim.history[].by` may be
   `client`, `insurer`, `tpa` or `garage`.
   Not in the data (type only, for run-time flows): policy `placing`,
   `cover-confirmed`, `issued`; commission `expected`, `on-statement`,
   `resolved`; invoice `refunded`.
3. Skills: superpowers:test-driven-development and
   writing-quality:claim-boundary-checker are not in this session's
   skill list, so I could not load them. I wrote the tests with the
   code and checked the data text by hand: no compliance, authority or
   police or licensing names; no "approved" (a test scans the data).
   Fault slip colour meanings are left for the owner to confirm.
Checks after the round: `pnpm -r typecheck` exit 0 (golden not re-run: only new files under demo-data/src/broker changed), `pnpm lines`
ok, demo-data 80 files and 854 tests passed.

## Left open

- Nothing in the web app reads this yet (W1 to W12 do).
- Group-medical premiums are far above the motor premiums by design of
  the sample rates; tune `rating.ts` if a demo wants a different mix.
