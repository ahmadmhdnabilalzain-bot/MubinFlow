STATUS: DONE

# F0a: broker sector and demo company (no broker data)

Branch `claude/broker-f0a`, from `origin/claude/broker-main`.
Link to the company: `/?tenant=sahra` (the bank stays the default).

## What was built

**1. A real "broker" sector, not an insurer sub-profile.** It was not
too invasive: `pnpm -r typecheck` found no exhaustive switch, and a grep
found the string switches (listed below). A broker places risk and earns
commission; it carries no risk, so it is its own profile.

| Where | Answer for a broker |
|---|---|
| `packages/tenant/src/config.ts` | `SECTOR_PROFILES` gains `broker` |
| `packages/tenant/layers/sectors.ts` | `SECTOR_BROKER`: words "the broker", "office/offices" (English and Arabic); salary-file route `unconfirmed`, as for the insurer (no verdict); `commissions` and `regulated-roles` on; `regulated.enabled` |
| `packages/tenant/layers/vocabulary.ts` | `broker: null` (no seed vocabulary) |
| `packages/tenant/src/tenants.ts` | `resolveSector` takes `SectorProfile`; `PACKS.sahra` |
| `apps/web/src/tenant/workforce.ts` | broker -> `"broker"` workforce |
| `apps/web/src/tenant/say.ts` | no Central Bank for a broker: "the regulator" (the product names no authority for a broker) |
| `apps/web/src/ledger/sources.ts` | broker keeps books (mode `B`) like a company; bank and insurer stay sub-ledger |
| `packages/contract/src/modules/finance.ts` | `FinanceSector` gains `broker`: chart template `sme`, entity mode `books` |
| `packages/demo-data/src/intel-governance-modules.ts` | `GovSector` gains `broker`: flags as the insurer, route `unconfirmed` |
| `apps/web/src/intel/governance/modules.ts` | the binder reads the sector from the pack for `?tenant=sahra` only (explicit `?sector=` wins; other companies keep the old default) |
| `apps/web/src/demo/intel-ops-state.ts`, `intel/ops/ops-modules.ts` | `OpsSector` gains `broker` = the insurer's defaults (office based: the two field modules stay off) |
| `apps/web/src/emirati/words.json` | sector noun "insurance brokers" (English, Arabic) |

**Module defaults (existing modules).** Only modules that name sectors
change; every module with no `sectors` is on for all sectors as before.

| Module | bank | insurer | sme | broker |
|---|---|---|---|---|
| `commissions` | off | off in layer, on in Najma pack (as before) | off | **on** (layer and pack) |
| `regulated-roles` | off | on | off | **on** (record keeping only) |
| `sales-commission` | on | off | off | off (bank relationship-manager wording; W9 builds producer splits) |
| `labour` | off | off | on | off |
| `bankchan-status`, `acct-split` | off | off | off | off |

Bank, insurer and sme defaults are unchanged (asserted in tests).

**2. Demo company.** `packages/tenant/packs/sahra.ts`: "Sahra Demo
Insurance Brokers" (Arabic name written too), Dubai, Business Bay head
office, fictional address and phone, words `employer` = the name, two
sample role-register entries (principal broker, head of finance). Name
check: I know of no UAE brokerage by this name; "Demo" is in it.
Change it if you do.

**3. Staff.** `packages/demo-data/src/workforce-broker.ts` (copied from
the insurer file): the same 31 seats slot for slot (keys, departments,
grades, nationalities, birth years, genders, case tags unchanged), 31
fictional Latin-script names (`nameAr` null) that collide with no other
seed. Registered in `workforce.ts` (`WORKFORCE_IDS`, `SEEDS`) and
`apps/web/src/tenant/workforce.ts`. Words: principal broker (gm seat),
sales team manager (the two `branch-manager` slots, manager seat), motor
producers (`teller` slots), client service officers, head of medical
accounts, senior medical account handlers, medical account handlers,
claims manager and claims officers, premium collections officers, policy
servicing officers, operations, finance, HR, IT. Departments: Motor
sales, Medical accounts, Operations, Claims. Offices: head office
(Dubai), Abu Dhabi office, Dubai sales office. Pay bands are the broker's own.

**4. Switch.** The demo companies are chosen only by `?tenant=<id>`
(`tenantIdOf`); there is no picker in the UI. `sahra` is added to
`PACKS`, so the link works, each company keeps its own kept story
(`storyKey`), and an unknown id still falls back to the bank.

**5. Tests added.**
- `packages/tenant/tests/broker.test.ts` (sector, layer, words, route,
  module defaults per sector, the pack lints clean)
- `packages/demo-data/tests/workforce-broker.test.ts` (31 seats slot
  for slot, no bank word, no Arabic name, restore on switch back)
- `apps/web/tests/unit/tenant-broker.test.tsx` (switch, regulator, ledger
  mode, workforce, governance sector, module defaults per company)
- `apps/web/e2e/broker-company.spec.ts`, in the new quick shard
  `broker` (`scripts/e2e-shards.mjs`, `e2e/shards.d/broker.json`; later
  broker specs add themselves to that file). Home as hr, gm, employee
  at desktop and phone: company name shows, no "Zarqan", no sideways
  scroll, no page error; people list shows the broker's staff and
  departments; the bank is still the default.

## A fix outside the brief (shared CSS, no text change)

The employee Home at 360 and 375 px scrolled sideways in EVERY company,
the bank too (the "Everyday jobs" card grew to its tiles' minimum width;
`phone-no-sideways.spec.ts` only checks HR). The new spec found it. One
line in `apps/web/src/home/Self.module.css` (`.jobs` gets
`grid-template-columns: minmax(0, 1fr)`) fixes it; measured 360/375/390
now fit. No golden text changed.

## Checks (real exit codes, foreground)

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 ("line length ok") |
| `pnpm -r typecheck` | exit 0 |
| `packages/tenant` vitest | 6 files, 112 passed |
| `packages/demo-data` vitest | 80 files, 829 passed |
| `packages/contract` vitest | 36 files, 321 passed |
| `packages/api` finance-module, tenant-config-routes, ledger-pages | 25 passed (the rest of the api suite needs Postgres; not run) |
| `apps/web` `vitest run tests/unit` (whole folder) | 768 files, 9442 passed, 1 skipped |
| `node --test scripts/e2e-shards.test.mjs` and `e2e-shard verify` | pass (exit 0) |
| `e2e/broker-company.spec.ts`, desktop and phone | 10 passed |
| golden shard, no `GOLDEN_WRITE` | passed (2 passed, 634 s); `e2e/golden/*` untouched (`git diff` empty) |

I did not run `leak-bank-hidden` or the other walks: no bank page or
text changed, and only one other file touched shared UI (the CSS line).

## Left open (for the controller, J1 and phase 3)

1. **Database.** `packages/api/migrations/2001_tenant_profile.sql` has
   `CHECK (sector IN ('bank','insurer','sme'))`, so a real tenant cannot
   be stored as `broker` until a migration widens it (drop the check
   `tenant_profile_sector_check`, add one with `'broker'`). I did not add
   it: no Postgres here to prove it, and the demo does not use the
   table. `ledger_entities.chart_template` needs nothing (the broker
   uses the `sme` chart).
2. **HR sector pickers** (`intel/workforce/Settings.tsx`,
   `intel/ops/Settings.tsx`, `intel/people/*`) list bank, insurer, sme.
   Adding a broker button would add lines to the bank golden text, so I
   left them. Their starting profile is the bank in every company
   (already true for Najma), so the Emiratisation page in the broker
   company opens with the bank's sector target until HR changes it. A
   Profile `broker` with no sector target (as sme) would fix it.
3. **Existing e2e walks** (`leak-scan`, `no-blank-page`,
   `no-dead-clicks`, `scenario-flows`) list najma, mirsal, elnilein.
   Add `sahra` in phase 3 (I did not edit existing specs).
4. **Seat names** on Home and the role menu are still the shared ones
   ("General manager", "Team manager"); J1 maps them to principal broker
   and sales team manager.
5. **Ledger books mode** for the broker is a decision (see table): W9
   adds brokerage-income and VAT accounts. I did not load the ledger
   pages in the broker company in a browser walk.
6. `commissions` is on in the broker LAYER (the insurer layer keeps it
   off until the company enters its plan terms, register IN01). Revert
   to pack-only if you prefer the insurer's rule.
