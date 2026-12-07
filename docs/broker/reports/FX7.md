STATUS: DONE

# FX7: health purchase and campaign links, AW14 fixes

Branch `claude/broker-fx7` from `claude/broker-int` (82954173c, nothing
newer at merge time). No sub-agents, no pull request, no deploy. The bank
is unchanged (no bank file touched; the golden shard is byte-identical).
Screenshots: `docs/broker/look/fx7/` (`d-` 1440x900, `m-` 390x844).

## Per finding

| # | What changed | How checked |
|---|--------------|-------------|
| 4 | `Journey.tsx` passes the resolved person (`pre`) to `HealthJourney`; the shared page shell shows "Welcome, <first name>" for motor and health (one helper, `known.ts firstName`). Name, email and phone are filled; contacts and clients of a campaign now carry their email and mobile (`campaignLinks`, `knownPeople`). Health reports opened / started / quotes / bought to the campaign (`health/actions.ts trackAction`, net premium on "bought"); the lead source is "Campaign". | unit `broker-fx7` (#4); e2e `broker-fx7` (link greets, fills, results Opened/Started/Saw quotes/Bought = 1) |
| 7 | My cover for a policy still with the insurer: no cut title, plain status "Payment received. Your policy is with the insurer; cards come when it is issued.", no cards. | e2e `broker-fx7` (buyer, "yes") |
| 8 | Compare opens alone (list, filters and bar hidden, page stays short); scroller is a focusable region with a visible hint on phones and sticky row labels; checkbox and radio inputs 24 px in 44 px rows. | e2e `broker-fx7` (phone: hint, sticky, 44 px, page < 3,500 px), screenshot `m-compare.png` |
| 9 | Health leads, opportunities, contacts and companies are left with no owner, so they land in "New leads to assign"; the story's tasks wait with the sales team manager (slot SM-01 from `broker-book/staff.ts`). Motor was already unowned. The seat Aisha Al Muhairi takes its title from the slot table (`salespersonOf`), so start screen and app agree ("Account handler"). | unit `broker-fx7` (#9, `unassignedLeads`); `start-screen.test.ts` |
| 10 | Opportunity value is the net premium; a won deal's weighted value equals its value (`Opportunity.tsx`). | unit `broker-fx7` (value = net < total) |
| 11 | Medical invoices carry the book's style `INV-2026-00128`, numbered on from the data set's last (`broker-premiums/issued.ts medicalInvoiceNos`); the app overlay reads the same number; the app's receipt number is the done page's `RC-ON-0001`; the premium-book row shows the policy number (invoice carries the sale's policy id). Motor invoice numbers untouched (FX2). | unit `broker-fx7` (#11); e2e `broker-fx7` (app Payments and premium book show one number, no `INV-ON-` or `RC-OL-`) |
| 12 | Premium book: "Premium held" summary line and a note (collected online while the insurer reviews a "yes"; invoice when issued; refunded in full on a decline), English and Arabic. | e2e `broker-fx7` |
| 13 | Review and receipt list each member's premium (they add up to premium before VAT); "You answered No to every question"; receipt total reads "Total paid". | unit `broker-fx7` (#13); screenshots `d-review.png`, `d-done.png` |
| 14 | The five Demo insurers differ per level in co-pay, deductible, dental, optical, wellness and pre-existing wait (prices unchanged); "1 clinic" plurals; deductible none reads "None". | unit `broker-fx7` (#14) |
| 15 | Gender, nationality group and salary band start on "Choose"; a message says what to pick; the date field refuses dates after today with a hint and a clear message. | unit and e2e `broker-fx7` |
| 16 | Documents lists the member cards of an issued medical policy; the upload list offers Emirates ID and passport and visa to a medical-only client. | e2e `broker-fx7` |
| 17 | Preview and results show "Personal quote link" (full link only as the copy button's `data-link`); sentence case after a full stop; default texts reworded; owner choices show name and job (job from the slot table). | unit `broker-fx7` (#17); e2e `broker-campaigns` |

## Assertions updated (each was wrong, nothing weakened)

- `tests/unit/start-screen.test.ts`, `e2e/broker-start.spec.ts`: the
  second handler seat reads "Account handler", not "Salesperson" (#9).
- `tests/unit/broker-funnel-health.test.ts`: the handler task of a "yes"
  sale is owned by the sales team manager, not Jerome (#9).
- `e2e/broker-campaigns.spec.ts`: previews and results show "Personal
  quote link", not the raw token; the token is read from the copy
  button (#17).
- `e2e/broker-health-journey.spec.ts`: the helper now chooses gender and
  nationality (nothing is preselected, #15). No assertion changed.
- `tests/unit/crm-removal.test.ts`: manifest entry for the new unit spec.

## New tests

`tests/unit/broker-fx7.test.ts` (9 tests) and `e2e/broker-fx7.spec.ts`
(6 tests, desktop and phone), in `e2e/shards.d/broker-fx7.json`
(`e2e-shard verify` exit 0).

## Checks

| Check | Result |
|-------|--------|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| vitest (list from the brief plus `start-screen`, `broker-fx7`) | 110 files, exit 0 (re-run after the manifest entry) |
| `E2E_COMPANY=broker E2E_PORT=4482 ... broker` | 315 passed, 1 skipped, 6 failed, all six in `broker-fx1.spec.ts` (motor funnel); they fail the same on an untouched `82954173c` (checked in a worktree), so not caused by FX7 |
| `E2E_PORT=4491 ... broker-comms` | 14 passed, exit 0 |
| `E2E_PORT=4481 ... golden` | 2 passed, exit 0, no GOLDEN_WRITE |
| `e2e-shard verify` | exit 0 |

## Notes for the controller

- The six `broker-fx1` failures ("Follow up the unfinished online quote"
  not on the handler's list, Client 360 receipt, Bind and issue 44 px)
  come from the motor funnel's owner-less rows against FX1's spec.
- `origin/claude/broker-int` moved during the work (BK3, D3): merged
  before the push; after it `pnpm lines`, `pnpm -r typecheck` (exit 0),
  the unit list (111 files, 1,564 tests) and the broker-fx7, health,
  campaigns and start specs (50) pass. The full broker, comms and golden
  shards above ran just before that merge.
- Not done (outside the brief): AW14 #18 to #21 and "Get a new quote"
  going to motor only; the premium book's payment id for a health sale
  is still the book's own (the receipt number is shown on the done page
  and in the app).
