STATUS: DONE

# FL1: fleet actions (broker edition)

Branch `claude/broker-fl1`, from `claude/broker-int`; `broker-int`
merged again before the final checks (it brought in LK3's work; no
conflicts). Fixes AW7 findings 8, 9, 10 and 19.

## What was built (`apps/web/src/broker-fleets/`)

| Ask | Where | Result |
|---|---|---|
| 1. Add / remove a vehicle, pro-rata | `AddVehicle.tsx`, `RemoveVehicle.tsx`, `endorse.ts`, `pricing.ts`, `view.ts`, `state.ts` | Plate, make/model, year, value, use (SAMPLE registration card button fills it, as the quotation builder does). Remove: choose a vehicle and a date. Each makes a fleet endorsement with the pro-rata premium (or credit) and "Why this figure" (`Why.tsx`) |
| 1. Confirmation and "Raise the charge" | `Endorsements.tsx` | Requested, sent to the insurer, insurer confirmed, then "Raise the charge" (or "Raise the credit note") dispatches the existing `bkprem-endorsement-invoice`: same premium-book path as group medical, no second route. Invoice or credit note number links to the premium book. Taking back is allowed until it is invoiced |
| 2. Certificate per vehicle | `Certificate.tsx` | Row button opens a SAMPLE certificate (labelled Demo and "SAMPLE - fictional") with a download. A vehicle added in the demo gets it once the insurer has confirmed. No live policy: said in words |
| 3. Fleet renewal | `renewal.ts`, `FleetPage.tsx` | "Start fleet renewal" now opens a draft renewal quotation (through `bq-put`, so Quotations and its renewal link move) carrying the multi-car discount, and says who acts next. "Take back" removes the draft too |
| 4. Discount rule line | `rules.ts` `discountRuleWords` | "Discount rule: 2 vehicles: 5% off. 3 to 4 vehicles: 8% off. 5 or more vehicles: 10% off." (the rule the data uses; the data has no 10-vehicle band) |
| 5. Expired registrations | `rules.ts` `registrationExpired` | Chip "Registration expired on 7 October 2026" on every vehicle whose date is before the demo's today. Dates now use the app's formatter on the fleet page |

## The arithmetic (whole fils, half up, VAT 5%)

Reuses group medical's `workOut`, `daysLeft`, `termOf`.
Annual premium: the vehicle's own policy premium if it has one,
otherwise the sample insurer panel's rating of the fleet's insurer
(the quotation builder's `rateMotor`, fleet driver profile 38 years,
3 clear years). Then:

- multi-car discount taken off the annual premium. An added vehicle
  joins at the band of the fleet size after it; a removed vehicle leaves
  at the band it was charged at (the size before), so a removal is the
  exact opposite of the same addition;
- net annual x days left in the policy year / days in the year;
- VAT 5% on that; a credit is negative.

Example (tested): AED 8,000.00 annual, fleet of 4 grows to 5, effective
1 November 2026 in a 365-day year: 10% off = 7,200.00, x 61/365.

## Decisions

- The policy year is the fleet's lead live policy's year.
- The discount is a rule shown on the group, as before; nothing says an
  insurer has agreed it.
- New state: `brokerFleetEndorsements`, `nextFleetEndorsement`; three
  reducers and audit lines (declared in `kernel.expect.ts`). The
  existing renewal record gained an optional `quoteId`.
- All new words are in `words.ts`.

## Tests added

- `tests/unit/broker-fleets-endorse.test.ts` (15): add and remove
  maths, threshold crossing (4 to 5 vehicles, 5 to 4, 1 to 2), last day
  of the policy year, the working in words, date checks, the rule words,
  the expired-registration rule on the 20-car fleet, the store (duplicate
  refusal, one state at a time, undo until invoiced), the
  endorsement-to-invoice and credit-note path through the premium book,
  the fleet view and the renewal quotation.
- `e2e/broker-fleet-endorse.spec.ts` (3, desktop and phone): add a
  vehicle, confirm, raise the charge, the invoice number appears on the
  premium page; remove makes a credit note; certificate and renewal.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | 0 |
| `pnpm lines` | 0 (one over-long line caught and fixed) |
| demo-data vitest (not touched, run after the merge) | 95 files, 941 tests, passed |
| web unit: all `broker-*`, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, boundaries, kernel-registry (includes broker-p1-consistency, broker-fleets) | 60 files, 920 tests, passed, after the final merge |
| `e2e/broker-fleet*`, `broker-premiums*` against my server on 4533 | 26 passed |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | 153 passed, 1 skipped (not mine), exit 0 |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | 2 passed, exit 0 |

The two shards ran just before the last merge of `broker-int` (LK3's
commits); after it I re-ran typecheck, lines, the units and the fleet
and premium specs (all pass), not the full shards again.

Two earlier failures were mine and fixed: arabic-audit (text in
components, moved to `words.ts`) and style-rules (a `left:` key).

## Before and after

- Before: Harbour fleet had only "Start fleet renewal" ("Renewal started
  on 2026-10-27", no quotation), ISO dates, no discount rule, no flags.
- After: add / remove with pro-rata and "Why this figure"; invoice or
  credit note in the premium book; certificate per vehicle; a renewal
  draft carrying the discount and saying who acts next; the rule line;
  7 expired registrations flagged.

Screenshots (1440x900 and 390x844): `docs/broker/look/fl1/`
(fleet, add, endorsed, remove). I looked at them; a registration chip
overran its column in the first pass and now wraps.

## Left open

- Arabic is parked: the screens read English from `words.ts`.
- Home and Client 360 pick up the invoice through the premium book
  (`withEndorsed`); I checked the premium page in a browser, not those
  two screens.
- A fleet of one vehicle after removals keeps the band it was charged at
  for the credit; no minimum-fleet rule was added.
