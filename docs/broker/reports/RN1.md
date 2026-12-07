STATUS: DONE

# RN1: renewals are one story (broker edition)

Branch `claude/broker-rn1`, from `origin/claude/broker-int` (merged
again before the final checks: already up to date). No sub-agents, no
pull request, no deploy. Bank (Zarqan) and `e2e/golden` untouched.

## What was built

One renewal store, one counting function, one set of row actions.

- `broker-renewals/state.ts`: the store (`brokerRenewal`): outcomes by
  POLICY (renewed or lost, the reason id, a note, seat, day) and the
  reminder log. Actions `broker-renewal-close` and
  `broker-renewal-remind`; a lost renewal without a reason from the
  list is refused by the reducer. Reason list: Price; Moved to another
  broker; No response from the client; Cover no longer needed; Client
  has left the UAE; Another reason (needs words). Declared in
  `broker-renewals/kernel.expect.ts` (stateKeys, reducers, slices);
  audit lines for both actions (no client name, no amount).
- `broker-renewals/count.ts`: the pure counting (`openRenewals`,
  `countRows`, `renewalCounts`), like P1's `pastDueRows`. Read by:
  Home (`home/broker/model.ts` renewalWindows / renewalsAtRisk /
  renewalsWithin, `facts.ts` passes the store), the Renewals page, the
  CRM overview tile, the CRM renewals list and Client 360.
- `broker-renewals/RenewalActions.tsx`, `ReminderLog.tsx`: per row
  "Open client", "Open policy", "Send reminder" (simulated, "Demo:
  nothing was sent"; written to the client's messages through
  `broker-comms-send` and to the renewal's reminder log), "Start
  renewal quotation", "Mark renewed", "Mark lost" (inline form: reason
  list plus free text, "Pick a reason" until chosen).
- `#/broker/renewals` (`RenewalsView.tsx`): rows link to the client and
  the policy; same actions; "Closed here: N renewed, M lost".
- `#/crm/renewals` (`crm/renewals-broker.tsx`, broker company only; the
  bank list is untouched): lists the same policy renewals with the same
  actions and a "Renewals closed" list with the reason. Reached through
  the port `broker-links/renewals.ts` (the crm-boundary rule).
- `#/crm` overview (`crm/Overview.tsx`): "Renewals due" is the shared
  count; the access line reads the seat's real role (`BROKER_ROLE_KEY`).
- Client 360 (`broker-renewals/ClientRenewals.tsx`, in `Profile.tsx`):
  a "Renewals" block: open renewals, the outcome with its reason, the
  reminders sent.
- Comms (`broker-comms/vars.ts` `reminderVars`, `ClientMessages.tsx`):
  the "Renewal reminder" template is built from the DUE policy (number,
  line, end date as words), and a send is logged on the renewal.
- Quotation builder (`broker-quotes/Builder.tsx`): a renewal starts
  with the carried plan (or insurer) as option 1 and a "Carried over:
  plan, emirate." line. `emirateCase` (broker-quotes/words.ts) writes
  "Abu Dhabi".

## Before and after (AW8 findings)

| Item | Before | After |
|---|---|---|
| 1 / #3 Renewals page rows | only "Start renewal quotation"; no client or policy link | Open client, Open policy, Send reminder, Start renewal quotation, Mark renewed, Mark lost (reason) |
| 2 / #4 one story | CRM overview "Renewals due 0"; CRM list 6 rows "Not due yet"; Mark renewed moved only that row | overview 31 (23 within 45 days + 8 lapsed); CRM list 31 open (15 / 30 / 45 day figures 7 / 15 / 23, lapsed 8); one action moves Home, bands, overview, CRM list, Client 360 |
| #5 Mark lost | closed at once, no reason | asks for a reason, stores it, shown on the CRM list and Client 360 |
| 3 / #6 renewal quotation | plan not carried; "not sold in abu dhabi" | plan carried as option 1; "not sold in Abu Dhabi" |
| 4 / #7 reminder template | other policy, ISO date, no log | due policy, "26 December 2026", logged on the renewal; row step turns "Sent (simulated)" |
| 5 / #11 CRM overview | "Your access: Sales manager" for the principal broker; "Renewals due 0" | "Principal broker"; renewals follow item 2 |
| 6 / #21 wording | "The 45-day reminder has gone out." | "... has gone out or is due today." |

Counts (demo day 7 December 2026): Home 7 / 15 / 23 due in 15 / 30 /
45 days; bands 8 / 8 / 7 / 11 and lapsed 8. After marking a policy
ending within 15 days renewed: Home 6 / 14 / 22, bands 8 / 8 / 6 / 11,
overview 22 + 8 = 30. After marking a lapsed one lost: lapsed 7.

## Tests added (never edited an existing one)

- `tests/unit/broker-renewal-store.test.ts`: reducer, the reason list,
  outcome errors, one outcome per policy, reminder ids.
- `tests/unit/crm-broker-renewal-consistency.test.ts`: the same numbers
  on Home, the Renewals page, the CRM overview and the CRM list, before
  and after renewed / lost, checked against a count worked out here
  from the policies alone. (Named `crm-` because crm-removal lists any
  file outside the crm folders that mentions crm; I added no entry to
  any allow-list.)
- `tests/unit/broker-renewal-quote.test.ts`: the emirate wording.
- `e2e/crm-broker-renewal-story.spec.ts` (+ `shards.d` entry, shard
  `broker`): close moves every count; lost asks for a reason; reminder
  is logged with the Demo line; no sideways scroll at desktop and
  phone; the bank shows none of it.

## Checks (foreground, real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 |
| unit: tests/unit broker-*, crm-*, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, boundaries, kernel-registry, tenant-*, home-*, quotebuilder*, wiring-crm*, contracts-* | exit 0, 100 files, 1497 passed, 1 skipped |
| e2e broker-renewals, crm-broker-renewal-story, broker-homes against my server (4531) | exit 0, 65 passed, 1 skipped |
| `E2E_COMPANY=broker e2e-shard.mjs broker` | exit 0, 163 passed, 1 skipped |
| `e2e-shard.mjs crm` (bank) | exit 0, 10 passed, 2 skipped |
| `e2e-shard.mjs golden` (no GOLDEN_WRITE) | exit 0, 2 passed, unchanged |

Screenshots (1440x900 and 390x844, scale 1) in `docs/broker/look/rn1/`:
broker-renewals, crm-renewals, crm-overview. I looked at them: no
sideways scroll, actions wrap on the phone, the figures match Home.

## Decisions and left open

- A first draft changed the rating engine's message to capitals; the
  existing test `quotebuilder-medical` expects the lowercase key, so
  the engine is untouched and the broker page writes the capitals.
- "Renewals due" on the CRM overview = open renewals within 45 days
  plus lapsed (31): the reminders that have started or passed.
- CRM renewal reports (`#/crm/reports/renewals`) still read the CRM's
  own records; only the list, overview and outcomes were moved.
- Client 360's "Messages" panel still reads the data set's messages
  only; the reminder shows in the Renewals block and on the messages
  page (`#/broker/comms/client/<id>`), where CS1 works.
- Layout of the Renewals page head overlaps the tab bar at 1440
  (LK1's task); not touched.
