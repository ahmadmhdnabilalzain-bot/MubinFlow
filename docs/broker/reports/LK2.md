STATUS: DONE

# LK2: broker look fixes (insights, pipeline, new quotation)

Branch `claude/broker-lk2` from `origin/claude/broker-int`, merged with
`origin/claude/broker-int` again before the final checks. Screenshots
(1440x900 and 390x844, scale 1) are in `docs/broker/look/lk2/`.

## Before and after

1. `#/broker-insights`
   - Before: uneven KPI cards; "Clients and their cover" three times;
     tab bar clipped at 390; "Why this figure" in every cell, one word
     per line; Premium and Share headers off their values.
   - After: each card has exactly one link to its own list (Premium
     invoices, Clients and their cover, Due for renewal, Past due
     invoices); cards in a row are equal height, links on one line; the
     tabs wrap onto rows (all 44 px, none clipped); one "Why this
     figure" per table (opens the first row's working); each figure
     itself opens its own working. Cause of the misaligned headers: a
     `.table td` rule beat `.num`; fixed with `td.num`.
2. `#/crm/pipeline` (broker)
   - Before: Binding column cut at 1440; "Company: Tariq Haddad";
     two chip rows (about 330 px) on a phone.
   - After: stage columns wrap in whole columns (4 and 3 at 1440), no
     clipping, no "scroll sideways" line (words removed, English and
     Arabic); a person shows "Client: name" (company names carrying
     "Demo" keep "Company:"); on a phone the section tabs are one
     select. Broker only; the bank board and tabs are unchanged.
     `pipe.introBroker` and the growth rule are kept.
3. `#/broker/quotes/new`
   - Before: tick rows and Included / Not offered rows misaligned.
   - After: every add-on row has the same slots (44 px control slot,
     name over price or status), aligned across the five cards; the
     "Start from" template buttons sit at the top of the form.

## Files

`broker-insights/*` (view, panels, table, css), `crm/Pipeline.tsx`,
`crm/bits.tsx` (Tabs), `crm/pipe-util.ts` (`ownerLine`), `crm/*.css`,
`crm/words-pipeline.ts`, `broker-quotes/Results.tsx`, `Builder.tsx`,
`bq.module.css`. New unit test
`tests/unit/crm-pipeline-owner-line.test.ts`.

## Checks (real results)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 (after the final merge) |
| `pnpm lines` | exit 0, max 80 |
| Unit: arabic-audit, arabic-surfaces, style-rules, rtl-css, module-state, crm-removal, broker-quotes*, crm-pipeline*, crm-broker-*, broker-insights* | 17 files, 217 tests passed |
| e2e broker-insights, broker-quotes, crm-broker-issue on my broker server | 40 passed; 2 failed: "the bank never shows the page or the broker stages" opens `/` and needs a bank build, so it is not meaningful on a broker build; it is covered by the crm shard below |
| `E2E_COMPANY=broker e2e-shard broker` | passed (153 passed, 1 skipped) |
| `e2e-shard crm` (bank build) | passed (10 passed, 2 skipped) |
| `e2e-shard golden`, no GOLDEN_WRITE | passed (2 passed): the bank did not change |

The shard runs started after merging broker-int; the merge at the end
only brought report files and the unit and static checks were repeated.

## Open

- "Why this figure" per table opens the working of the first row as
  the worked example; every other figure opens its own working by a
  click on the figure.
