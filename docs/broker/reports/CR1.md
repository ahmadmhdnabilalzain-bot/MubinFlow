STATUS: DONE

# CR1: broker desk fixes from the AW8 walk

Branch `claude/broker-cr1`, from `origin/claude/broker-int`, merged again
before the final checks. Seats checked: gm, manager, employee.

## What changed (before -> after)

| AW8 | Before | After |
|---|---|---|
| 8 | Templates page listed "Bank products desk" in the broker company | Broker company lists its own pipeline template only; the bank keeps its four (`crm/templates.ts`) |
| 9 | "New quotation" on an opportunity opened a generic line-item form; panel quotation said "None linked" | In the broker company it opens `#/broker/quotes/new?opp=<id>`: client, line and prospect from the opportunity. Saving or issuing links it (`broker-desk-link` attaches kind "Insurer panel quotation"). The quotation page reads "Opportunity: <name>, stage <stage>". Quote comparison now needs that attachment (template change); seeded opportunities at or past that stage carry one. `broker-desk-accept` is kept and now lands on the linked opportunity (`crmOppId`) |
| 10 | Every converted lead made a company | Broker: a person lead is a contact only; a business (group medical, or a named contact differing from the lead name) also makes a company. Bank unchanged |
| 12 | Lists identical for every seat | BROKER.md does not set a list rule (BROKER-STATES says handlers *act on* own clients, not that they see only them). Everyone's book stays visible. **Owner question:** should account handlers see only their own clients, pipeline and leads? |
| 13 | Cross-sell text only | "Start quotation" (opens the panel builder, client and line filled) and "Add a follow-up" (task for the client's handler on the desk, one per open subject) on Client 360 and the Insights Cross-sell tab |
| 22 | "Mark as working" shown after Qualified; seed tasks months late | Working offered for new leads only; qualified for new/working. Seed task dates outside a week of the demo day are spread over -4..+5 days |

## Not done / open
- Home tile still shows a count and opens Book and scores (the tab is local state); the actions are on its Cross-sell tab and Client 360.
- No fleet offer type exists in the broker template; not added.
- The generic `#/crm/quotes/new/<opp>` form still opens if typed by address.

## Files
New: `crm/issue-link.ts`, `broker-quotes/opp-link.ts`, `broker-links/CrossActions.tsx`, `tests/unit/crm-cr1.test.ts`, `e2e/broker-cr1.spec.ts` (in the broker shard). `crm-removal` manifest: six broker-quotes files added with reasons.
Screenshots: `docs/broker/look/cr1/` (1440x900 and 390x844).

## Checks

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 (max 80) |
| Unit: all tests/unit broker-*, crm-*, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, boundaries, kernel-registry, tenant-* (82 files) | 1218 passed, 1 skipped (includes new `crm-cr1.test.ts`, 14 tests: template filter by sector, link stored and shown, lead conversion, follow-up, seed dates; `crm-removal` and `crm-boundary` green) |
| Unit: packages/contract (template change) | 321 passed |
| Unit: contracts-crm-port, home-broker-model, module-boundary, wiring-crm-* | 41 passed |
| e2e against my broker server: broker-cr1, broker-quotes, crm-broker-issue | 37 passed; the 2 failures are the bank-only "bank never shows the broker stages" test, which needs the bank company (passes in the bank shard) |
| Broker shard (`E2E_COMPANY=broker ... broker`) | 165 passed, 1 skipped, exit 0 |
| Bank `crm` shard | 10 passed, 2 skipped, exit 0 |
| `golden` shard, no GOLDEN_WRITE | 2 passed, exit 0; `e2e/golden` untouched |

`node scripts/e2e-shard.mjs verify` reports `e2e/broker-medical-steps.spec.ts` is in no shard. That spec is not mine; left as is.
