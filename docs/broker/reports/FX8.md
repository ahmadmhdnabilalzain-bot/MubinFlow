STATUS: DONE

# FX8: visual fixes on the broker staff pages (V7 findings)

Branch `claude/broker-fx8`, from `claude/broker-int` (merged again before the
last checks). No sub-agents, no pull request, nothing deployed. Golden not
written (never `GOLDEN_WRITE`).

## Per finding

| # | What changed | How checked |
|---|---|---|
| 17 | New shared `Page` (ui/templates) is the page frame; invoice, message thread, templates, medical claim and motor claim use it (also their "not found" branches). | `broker-fx8.spec` (title gutter >= 15 px at both widths); after shots, no sideways scroll. |
| 18 | Medical claim rebuilt on `RecordTabs`: header card, cards (client line, details, history, follow-ups, related), side summary and a next-step bar with "Close the claim". One tab, so every card is visible and the existing medical specs pass unchanged. Handlers show names (`handler.ts`: slot to person through the slot table `broker-book/staff.ts`, or a roster id, else the job word). | `broker-medical` shard; `tests/unit/broker-fx8.test.ts`; spec checks no "Account handler 0n". Note: AH-02 is Aisha Al Muhairi in the slot table, not Jerome Castillo as V7 wrote. |
| 12 | **Not reproduced.** In a live browser the bars have real heights at 390 and 1440. The V7 blank bars (and the empty executive dashboard cards, #75) are the entrance animation, which holds bars at frame 0 until the chart scrolls into view; a full-page capture never scrolls. Chart component left alone. | Playwright measurement of the rect heights; new spec waits for the entrance and checks 5 bars. Performance shots in `fx8/` are viewport shots for that reason. |
| 13 | `ReportPage` takes a `roomy` prop (off by default, so the bank is unchanged): name column keeps a width, a line break shows, figure columns wrap between words. Person cell is two lines (name, role); caption is "Dark bars: month target reached."; axis labels are first names. | After shot 1440: table fits its card; spec checks caption and no `PR-0n` labels. |
| 25 | Cards were already on a shared row grid. "Included" now draws a filled tick and "Not offered" a dash in the tick slot; "Start from" sits under the Client/Prospect/Line controls. | After shot `quote-new-1440.png`; `broker-quotes` specs pass. |
| 33 | Four seeded unfinished online quotes (fictional, "Demo" in names, plain dates, car, cheapest price from the same panel, step reached): `packages/demo-data/src/broker/online-quotes.ts`, built into rows by `broker-funnel/seed.ts`. They are read-only (not in the store), so no counts or pinned figures move. | Unit tests; spec; after shot. |
| 34 | Broker only: when no task and no message exist, the two empty blocks become one line. Not seeded (would move pinned counts). | After shot. |
| 35 | New leads block is not drawn when nothing waits at the start (it stays at 0 after the last one is given, as `broker-book.spec` expects). Not seeded. | `broker-book` spec passes. |
| 61 | Scan a document: one real page title (h1), the empty "Filed documents" card is hidden until something is filed. Not seeded. | See assertion change below. |
| 66 | Ask button sits above the bottom bar on phones; "Log arrival" bar hidden for the broker company; 44 px links in the renewals list, CRM renewals (client and policy), activities and the claims inbox. Pipeline list and ledger rows: `small-targets.mjs` reports 0 on `#/crm/pipeline` and `#/ledger/journals`; I did not find other targets there. | `scripts/small-targets.mjs` before/after on renewals (42 to 0), CRM renewals, activities (only 13 px checkboxes inside 44 px labels), inbox. |
| 20, 38 | "Start a renewal quotation" (client policy page; secondary in CRM rows) and "Start a motor claim" are 44 px buttons (`ActionLink` takes `button`). | After shots. |

## Assertions changed (listed, none weakened)

- `tests/unit/boundaries.test.ts`: the file allow-list for `@payroll/demo-data` imports gains `src/broker-funnel/seed.ts`.
- `e2e/broker-docs.spec.ts`: the "Scan a document" heading is checked as level 1 (it was level 2 under the now-hidden list's h1).

New: `tests/unit/broker-fx8.test.ts`, `e2e/broker-fx8.spec.ts` (shard `broker`, `e2e/shards.d/broker-fx8.json`).

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | ok (max 80) |
| `pnpm -r typecheck` | exit 0 |
| unit set (broker-*, module-*, kernel-registry, boundaries, arabic-audit, ui-conformance, style-rules, rtl-css, plus mine) | 90 files, 1327 tests pass |
| `packages/demo-data` vitest | 96 files, 945 tests pass |
| e2e `broker` (4482) | 317 passed, 6 failed, 1 skipped: all 6 are `broker-fx1.spec.ts` lines 64, 96, 197 (desktop and phone). The same three fail on an untouched `claude/broker-int` (desktop checked), so they are not from FX8. |
| e2e `broker-medical` (4492) | 17 passed, 1 skipped |
| e2e `golden` (4481) | 2 passed, byte-identical |
| e2e `core` (4483) | 215 passed, 13 skipped |

## Screenshots

`docs/broker/look/fx8/` (after, 1440x900 and 390x844) and `fx8/before/`
(the V7 captures of the same code, `docs/broker/look/v7`).

## Open

- `broker-fx1.spec.ts` three failures (pre-existing, owner of FX1/CP2 to look).
- #34, #35, #61 are hidden rather than seeded.
