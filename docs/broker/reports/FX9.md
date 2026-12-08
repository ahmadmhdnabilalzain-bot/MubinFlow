STATUS: DONE

# FX9: one sales vocabulary and one navigation level (broker)

Branch `claude/broker-fx9` from `claude/broker-int`; `origin/claude/broker-int`
merged just before the last checks (one conflict in `nav/broker-places.ts`:
CP2's `BROKER_RELABEL` kept, my two labels added to it). No sub-agents, no
pull request, nothing deployed. Words are in `docs/broker/VOCABULARY.md`.
Shots (before and after, 1440 and 390): `docs/broker/look/fx9/`.

## Findings

| # | What changed | How checked |
|---|---|---|
| 23 | The sales desk quotation list shows the broker number (qt-002; `crm/broker-seed.ts` ref) and the broker status words (Shared with the client, Issued, Declined; `.b` twin keys, broker only). Pages: "Quotations" (register) and "Pipeline quotations" (by opportunity, with a one-line intro saying so). | crm-quotes and quotes shots; unit tests |
| 24 | "Open quotations" = draft or waiting for the client (accepted has its own chip); one-line intro; chips wrap at 390 (`data-wrap`, broker only). | quotes-390 shot |
| 29 | One renewals place: "Renewals" (desk) and "Renewals list", a Renewals desk / Renewals list switch on both pages (`RenewalViews`). Old "Due for renewal" and "Pipeline renewals" gone. | renewals shots |
| 30 | Sales overview is the one name (nav, title). The CRM tab row is not shown in the broker (the Insurance sub-nav is the one level). Follow-ups and calls, Quotation follow-ups, Sales reports named alike in nav and title. | crm-overview shot |
| 65 | Home list titled "Inbox", Home row "Tasks" is "Inbox", "Announcements" is "Notices"; a lone "N in this list" card is dropped. | notices, inbox shots |
| 68 | The sales `Clients` page is "Invoiced clients" (nav and title). | unit test |
| 19 | No default "Open" mark when a page has no state (`PageHead`, `RecordTabs`, broker only). | shots |
| 50 | Lists: no round badge, no "N in the list" beside the title; count stays in the chips and the foot (broker only). | clients shot |
| 52 | Report pages and lists: the text "Download" menu is dropped, "Download PDF" stays (broker only). | commission shot |

The bank is unchanged: every change is gated by `state.crm.sector === "broker"`,
a `.b` key, `brokerLook()` or the broker nav table. Golden byte-identical.

## Assertions changed (word or label changed)

- `e2e/broker-links.spec.ts:148`: "Due for renewal" to "Renewals list".
- `tests/unit/client-wording.test.ts` lines 37 and 68: "Clients" to "Invoiced clients".

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | pass |
| `pnpm -r typecheck` | pass |
| vitest set (broker, crm, module, kernel, boundaries, arabic-audit, ui-conformance, crm-removal, home, client-wording) | 120 files, 1691 tests pass |
| shard broker (4482) | 367 passed, 1 skipped, 6 failed: all `broker-fx1.spec.ts` (lines 64, 96, 197, desktop and phone). The same three fail on the unchanged base build (desktop run checked). Not caused by FX9. |
| shard crm (4495) | pass (10 passed, 2 skipped) |
| shard people (4499) | 495 passed, 1 failed: `talentx-assess.spec.ts:152` phone; fails on the base build too. |
| shard golden (4481) | pass |

The crm, people and golden shards ran before the final merge; the broker shard
and unit set ran after it.
