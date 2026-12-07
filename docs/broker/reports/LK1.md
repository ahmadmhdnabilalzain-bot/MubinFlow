STATUS: DONE

# LK1: broker look fixes (renewals, compliance, home notices and tasks)

Branch `claude/broker-lk1`, from `origin/claude/broker-int` (merged again
before the final checks: already up to date). No sub-agents, no pull
request, no deploy. Golden files untouched; bank wording untouched.

## Before and after

| Item | Before | After |
|---|---|---|
| 1. `#/broker/renewals` | Heading on the chip row, no left gutter, fifth KPI card at the right edge, no gutters at 390 | Same centred column, `--page-pad` gutter and top space as the clients page (`renewals.module.css` `.page`); 16 px side gutter at 390. Screenshots show heading clear of the chips, cards inside the frame |
| 2. `#/broker/compliance` Activity | Pills flush left against the tab strip, first pill on the screen edge at 390; "2026-10-26"; "AH-01"; "call recording withdrawn..."; "Emirates ID on file: Emirates ID (SAMPLE)" | Pills use the list's own frame and gutter; "26 October 2026, 09:01" (`formatDate`, the app's formatter); staff by name through the staff slot table; sentences start with a capital; "Emirates ID on file (sample)" |
| 3. `#/home/notices`, `#/home/tasks` | HR wording; IT stock, Equipment records, Company cars, Traffic fines chips | Broker only: "News for the team from the principal broker and HR." and "Things to finish: renewals, quotations, claims and documents."; those four chips plus Fleet reminders are not listed for the broker company. Team today, Attendance today, IT requests stay |

## Files

- `broker-renewals/renewals.module.css`: page frame.
- `broker-compliance/compliance.module.css`: pill row frame.
- `broker-compliance/format.ts` (new, pure): `whenText`, `capital`, `byName`, `documentLine`, `SLOT_PERSON`.
- `broker-compliance/rows.ts`, `ActivityTab.tsx`, `source.ts`: use them.
- `home/inbox/broker-ledes.ts` (new): the wording gate, `inboxLede(kind, broker, lang, shipped)`; Arabic and every non-broker company keep the shipped line.
- `home/inbox/InboxPages.tsx`: calls the gate.
- `nav/broker-places.ts`: `BROKER_HIDDEN` (listed for no seat in the broker company; other companies get the same object back).

## Decisions

- Staff names: the broker data set has slots only. The sales desk already maps slot to roster person (`crm/broker-seed.ts` `SLOT_EMP`). The compliance module may not import the CRM (the crm-removal test), so `SLOT_PERSON` is a copy kept equal by a test added to `crm-broker-seed.test.ts`. Seats recorded this session ("gm") resolve through the first slot meant for that seat.
- Fleet reminders was hidden as well as the four named chips: it is a company-cars reminder.
- Not changed: the "Open" status chip beside page titles, Arabic wording (parked for the broker edition), and the Certificate and Policy schedule document lines ("Certificate on file: Insurance certificate ...") because their titles add detail.

## Tests added

- `tests/unit/broker-lk1-wording.test.ts`: dates in words, names, capitals, document line, real rows, wording gate (broker, bank, Arabic), hidden chips (bank untouched).
- `tests/unit/crm-broker-seed.test.ts`: one case, slot table equal.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` (after removing e2e-progress) | exit 0 |
| Unit tests, 17 whole files: broker-lk1-wording, crm-broker-seed, broker-compliance, broker-nav, broker-renewals, broker-renewals-work, home-broker-inbox, home-inbox, home-broker-model, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, boundaries, shell-nav | 17 files, 230 tests passed |
| e2e on my server (broker, port 4511): broker-renewals, broker-compliance, broker-homes, c4-notices, desktop and phone | 75 passed, 1 skipped, exit 0 |
| Broker shard `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` (after merging broker-int, which was up to date) | passed: 149 passed, 1 skipped, exit 0 |
| Golden shard `node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE | First run: `hr` passed (5.6 min); `gm` hit the test's own 600 s limit while walking routes (a time-out, not a text difference; no diff was reported). Rerun of `gm` alone: passed (5.3 min), exit 0. So both golden texts match; the full shard did not pass in one run on this 4-core machine. |

An earlier unit run failed `crm-removal` because my new file imported the CRM; fixed (see Decisions), and the final run above passes.

## Screenshots

`docs/broker/look/lk1/{renewals,compliance,notices,tasks}-{1440,390}.png`
(first screen, deviceScaleFactor 1, signed in as gm; I opened each). No
sideways scroll on any of the eight.

## Left open

- The "Open" status chip beside page titles, the Log arrival bar on phones, and the other V6 items outside this brief.
- The golden shard's gm walk is close to its 600 s limit on a busy machine; worth a look if the controller sees it time out.
