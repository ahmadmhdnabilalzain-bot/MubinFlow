STATUS: DONE

# FX5: the company app, AW12 findings fixed

Branch `claude/broker-fx5` from `claude/broker-int` (82954173c; the merge
of the latest `claude/broker-int` was already up to date). No sub-agents.
The bank is untouched. Screenshots (1440x900 and 390x844) are in
`docs/broker/look/fx5/`.

## Per finding

| # | what changed | how checked |
|---|---|---|
| 1 | A company's add or remove vehicle request now makes a real fleet endorsement (same pro-rata and multi-car discount as the staff form, `broker-company/fleetAsk.ts`), marked `requestedBy`. The staff Fleets page shows "Requested by the company (name)" with the existing steps (send to the insurer, record the reply, raise the charge or credit, mark applied, take back). A CRM task "Add vehicle ...: company" is made for the company's account handler through a new optional `addTask` on the pipeline port. The company's own pages read the same step. Duplicate and out-of-year requests are refused with a reason. The old separate "Take it up" list was removed. | unit `broker-fx5.test.ts` (add, remove, steps, task, duplicate, date); e2e `broker-fx5.spec.ts` (company sends, staff sees row, sends to insurer, task on activities) |
| 2 | Home "Quote a new fleet" and "Quote group medical" open `#/client/request/fleet` and `.../group-medical` inside the company app: the public form reused, with company, contact, email, phone, emirate, licence, current insurer and renewal date filled in. Same opportunity and handler task as the public form. | unit (path rules); e2e (links open, filled, sample file, sent) |
| 3 | Trade licence and every policy schedule or certificate on Documents have "Open the sample (PDF)": official PDF path, labelled SAMPLE and Demo (`broker-company/docs.ts`). Raw file names are no longer shown. | unit (real PDF bytes, SAMPLE and Demo text); e2e (download) |
| 4 | The vehicle "Certificate" panel has "Open the sample certificate (PDF)" (the staff `certDoc`), with a SAMPLE and Demo line. | unit; e2e (download) |
| 7 | One premium both sides read: `broker-group-medical/premium.ts` (policy premium, moved only by this session's changes). Staff list and company page: "Annual premium, net of VAT" AED 405,450.00 for Harbour. Company: "Yearly cost, with 5% VAT" AED 425,722.50. Net plus 5% VAT equals the invoice. The per-member prices (age-band rates) are no longer summed as the policy premium. | unit: every group company, staff net + VAT = company total; every motor policy net + 5% = total |
| 9 | "Changes this month" counts changes asked for this month too, even when they start later. | unit |
| 11 | A leaver request names the employee's dependants on the form and sends a leaver endorsement for each. | unit (`dependantsOf`) |
| 12 | Fleet list: "Expired" (red) when the registration has ended, "Renew registration" within 30 days. | unit; e2e |
| 10 | Company door cards say "Sees the whole company: staff cover and fleet." and a note says roles are not narrowed yet. | unit (words); e2e |
| 23 | Choosing a seat on the start screen resets the address to Home and tells the router (`syncRoute`), so no seat inherits the last seat's page. | e2e (client, Switch view, staff Home, no refusal) |

Not touched (other sessions): wording findings (26, 27 stay as they were), assistant, public journeys, customer app.

## Changed existing assertions
- `e2e/broker-co1.spec.ts`: the staff fleet page no longer has a separate `company-fleet-requests` list; the check now reads the endorsement row (`fl-endorsement`).
- `tests/unit/crm-removal.test.ts`: two new files that mention the crm are added to its list (the unit test and the e2e spec).

## Shared files, smallest change
`broker-funnel/corporate/{Request,FleetRequest,GroupMedicalRequest}.tsx` (optional `prefill` and `embedded`), `kernel/opp-port.ts` and `crm/opp-port.ts` (optional `addTask`), `demo/route.ts` (`syncRoute`).

## Checks

| check | result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| vitest list from the brief + `broker-fx5.test.ts` | 88 of 89 files passed on the first run; the one failure (`crm-removal` list) was fixed and `crm-removal.test.ts` re-run: 9 of 9 pass. `broker-fx5.test.ts`: 24 of 24 |
| `E2E_COMPANY=broker E2E_PORT=4482 ... broker` | the shard needs more than its 15 minute default. Run with `--timeout=60`: 315 passed, 8 failed, 1 skipped; the 8 are the 3 `broker-fx1.spec.ts` tests (desktop and phone) plus my certificate check, fixed after and then passing in a re-run of the shard (fx5 and co1 all pass). The 3 fx1 tests fail the same way on untouched `claude/broker-int` (run separately) |
| `E2E_PORT=4485 ... security-controls` | 82 passed, 2 failed: `broker-portal.spec.ts:105` (desktop and phone). It fails the same way on untouched `claude/broker-int` |
| `E2E_PORT=4481 ... golden` | passed (2), byte-identical |
| `e2e-shard.mjs verify` | exit 0 (new spec in the broker shard through `e2e/shards.d/broker-fx5.json`) |

## Left open
- The 3 `broker-fx1.spec.ts` tests and `broker-portal.spec.ts:105` fail before this branch; not caused or fixed here.
- Pinned figures not moved (overdue AED 45,659.25 across 6 invoices on the staff Home in the screenshots; commission 12,315.18 untouched).
- A company's added vehicle shows on the staff fleet list as "Certificate after the insurer confirms" until applied, as for a staff add.
