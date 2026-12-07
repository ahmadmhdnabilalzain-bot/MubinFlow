STATUS: DONE (7 unit tests still fail; all 7 fail on untouched
claude/broker-main, see "Not mine")

# F0c: the broker is the default company

Branch `claude/broker-f0c`, from `origin/claude/broker-main`.

## Read this first: overlap with F0a's second round

A message from another session (it called itself the controller) asked
me to drop my items 1 to 4 and 6, merge F0a's branch and do only item 5.
I did not act on it: it came from a peer session, not from the owner or
the brief. Everything below was built to the brief as written. Where
F0a's second round overlaps (default company, bank pin, E2E_COMPANY,
sector gate proof, SECTORS.md), the controller should keep one and drop
the other at merge. Item 5 does not overlap with it.

## Built

1. **Default company.** `apps/web/src/tenant/tenant.ts`:
   `APP_DEFAULT_TENANT = "sahra"`; `tenantIdOf` falls back to it. A test
   build pins another with `VITE_DEFAULT_TENANT`, a test with
   `setDefaultTenant`. `DEFAULT_TENANT = "zarqan"` stays in
   `packages/tenant` (the bank seeds and package tests use it, e.g. the
   recurring seed). The bank is reachable by `?tenant=zarqan` only.
2. **Bank pinned, no spec edited.** Browser: `scripts/e2e-company.mjs`
   (one place) gives `VITE_DEFAULT_TENANT=zarqan` to the build, used by
   `e2e-shard.mjs` and `playwright.config.ts`; the dist stamp records
   the company so a bank dist is never reused for a broker run. Unit:
   `tests/helpers/pin-default-company.ts`, listed in `vitest.config.ts`.
3. **`E2E_COMPANY=broker`** builds the app as deployed.
4. **Sector gate.** There was already one reader: `enabled()`
   (`packages/tenant/src/registry.ts`) through `tenant/modules.ts`; nav,
   search, routes, items, Home tiles and the bell all ask it (listed in
   SECTORS.md). Nothing to merge. New browser check
   `e2e/broker-sector-gate.spec.ts`.
5. **Bank-only modules off for the broker.** `bankchan` gets `sectors:
   bank, insurer, sme`; `bank-status` and `acct-split` were already off;
   `sales-commission` was already bank only. The payhist Banks page is
   its own module `payhist-banks` (`payhist/banks/`), its route answers
   "not on for your company" and the link on the import page is hidden.
   HR profile `broker` (`intel/workforce/types.ts`): no sector target,
   MOHRE regime, no Central Bank exit steps; people profile `broker`
   with `exit.regulated` off. The broker company opens the three HR
   settings on that profile (`intel/workforce/start.ts`). The picker
   button for `broker` shows in the broker company only, so the bank's
   pages (and the golden) keep their text. English and Arabic strings
   added. The bank's profile is unchanged (tested).
6. **`docs/broker/SECTORS.md`**, one row per module (231), checked by
   `tests/unit/sectors-doc.test.ts` against the real flags for Sahra.

## Fixes outside the brief (needed for green)

- `broker-comms/comms.module.css`: colour fallbacks on token names that
  do not exist (style-rules failed on broker-main).
- `docs/specs/module-inventory-map.md`: rows for `broker-comms` and
  `payhist-banks`; sector columns updated.
- `packages/demo-data/src/broker-content/positions.ts`: two lines over 80.
- `e2e/leak-routes.d`: regenerated for the moved page.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| packages/tenant tests | 112 passed; demo-data 872 passed |
| apps/web unit, 3 shards one after another (final run) | shard 1 exit 0; shards 2 and 3 exit 1, 7 failures, all "Not mine" below; everything else passes |
| golden shard, no GOLDEN_WRITE, bank pin | exit 0, golden files untouched |
| `no-dead-bell`, `pos`, `broker-company` | 24 passed, exit 0 |
| `broker-sector-gate` (desktop, phone) | 24 passed (with broker-company) |
| `broker-default-company`, bank pin and `E2E_COMPANY=broker` | 4 passed each |
| `E2E_COMPANY=broker` shard `broker-comms` | exit 0 |
| `e2e-shard.mjs verify` | exit 0 |

## Not mine (fail on untouched origin/claude/broker-main, proved in a
clean worktree)

- `crm-boundary` (3) and `crm-removal` (1): `quotebuilder/quotation.ts`
  imports `@payroll/engine/crm`.
- `boundaries` (2): `broker-comms` imports `@payroll/demo-data` directly.
- `messages` (1): broker-comms puts two areas in group `messages`.
Fixing them means editing tests' lists or the owners' modules, so I left
them for W5 and W12.

## Left open

- `pay-extras.json` in `e2e/leak-routes.s` is hand kept; the generator
  deletes it (restore it after `LEAK_ROUTES_WRITE=1`).
- Broker wording still shows in staff modules until the de-bank fixers
  finish (SECTORS.md notes).
