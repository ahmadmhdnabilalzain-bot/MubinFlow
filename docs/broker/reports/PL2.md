STATUS: DONE (the new work is green; the broker and security-controls shards still show failures that also fail on untouched claude/broker-int, listed below)

# PL2: commercial property for companies (broker edition)

Branch `claude/broker-pl2` from `claude/broker-int` (up to date when
merged before the last checks). No sub-agents, no pull request, no
deploy, pushed only to `claude/broker-pl2`. Bank untouched.

## What was built

New module `apps/web/src/broker-property/` (words in `words.ts`,
`kernel.expect.ts`, row in `docs/specs/module-inventory-map.md`).

1. **Two company lines.** Offices and shops (property all risks with
   building, contents and fit-out; business interruption; money;
   fidelity guarantee; public liability). Factories and warehouses
   (property all risks or fire and allied perils with stock and
   machinery; machinery breakdown; business interruption; goods in
   transit as an option). `panel.ts`, `rating.ts`.
2. **Public request** `#/get-quote/property` (opens with no sign-in),
   also inside the company app at `#/client/request/property` with the
   company filled in. Company, trade licence (SAMPLE, read), activity,
   locations (emirate, area, building, construction, sprinklers, alarm,
   civil defence certificate), sums per location (building, contents,
   fit-out, stock, machinery), covers, loss history. A SAMPLE location
   and asset schedule (spreadsheet) fills the locations; a SAMPLE civil
   defence certificate (valid or expired) is read. Reader notes never
   block ("Warehouse 14 has no sum insured", "civil defence certificate
   expired on 12 September 2026"). Submitting makes an unowned CRM lead,
   its opportunity and the task "Prepare the property quotation", so it
   waits in the manager's "New leads to assign" (new optional port call
   `addLead`, crm side in `crm/opp-port.ts`). "Property" is offered on
   the start screen's company door ("New to us? A company can ask for a
   quotation"), the company app's quick actions, and campaigns (new goal
   "Company property", line "Company property").
3. **Staff** `#/broker-property` (Insurance > Property): requests,
   quotations, policies with 45/30/15-day renewal chips, own-book rule
   (a salesperson sees their clients; the manager sees all). Quotation
   page `#/broker-property/q/<id>`: four Demo insurers rate the same risk
   (rate per mille, deductibles, sub-limits, exclusions, "Why this
   figure"), up to three on the quotation, recommended one, broker fee,
   5% VAT, **survey flag** (required for AED 10m or more, heavy
   manufacturing, two or more claims, expired or missing civil defence
   certificate, no sprinklers on a large warehouse or factory) with an
   editable **survey note** and risk recommendations. Issue, share with
   the company; the company **accepts** (never "approve"); then **Bind
   and issue**: place with the insurer (Demo), cover note, policy number
   `PN-PRP-2026-nnnn`, premium paid. The premium is **invoiced in the
   premium book** (`INV-2026-00128`, line "Company property"; same
   numbering and 30-day terms as other issued policies). Commission is
   shown as expected on the insurer's statement (SAMPLE 12.5% to 16% of
   net premium by insurer) and is not kept out of the premium. Renewal:
   policies show the 45/30/15 window; "Start the renewal quotation"
   opens a draft; a "Company property renewals" panel sits on the
   Renewals page; **Client 360** shows the line.
4. **Company app** `#/client/property`: policies per location, quotation
   to accept, SAMPLE policy schedule and certificate PDFs (through
   `src/pdf`), premium to pay (card, Demo), changes (add a location or
   change a sum insured, with the pro-rata charge or credit and the
   working shown; steps requested, sent to the insurer, confirmed,
   charge invoiced, applied, taken back until invoiced), and "Start a
   property claim" (fire, water, theft, machinery breakdown, photos,
   status reported, loss adjuster assigned, assessed, settled; staff move
   it on from the policy page).
5. **Seeds** (`seed.ts`): five fictional policies for existing company
   clients: Harbour Demo Logistics LLC warehouse (ends 4 December 2026,
   45-day window), Mosaic Demo Printing Press factory (12 November 2026,
   30-day window), Olive Demo Trading Co warehouse, Dunes Demo
   Facilities Services office, Pearl Demo Interiors office. **They are
   kept outside the broker data set**: no invoice, statement or
   commission line was added, so the pinned figures cannot move (overdue
   AED 45,659.25 across 6 invoices; commission 12,315.18; expected
   12,304.38; splits 11,611.38; VAT 620.22). Renewal counts of the
   existing Renewals page are unchanged for the same reason (property
   renewals have their own panel).

## Shared files touched (small)
`kernel/opp-port.ts` + `crm/opp-port.ts` (`addLead`); contract CRM
template (two offer types) and its test line; `crm/issue-logic.ts`
(policy code); premium book (`issued.ts`, `world.ts`, `hooks.ts`,
`Cash.tsx`, `View.tsx`, a new line word); document reader (two papers
and the schedule sheet, `table` on a reading); funnel `link.ts`,
`Journey.tsx`, `b3/links.ts`; campaigns; start screen; client access and
shell; company overview and request; Client 360 and Renewals panels.
Test lines updated for these additions only: `crm-broker-seed` (offer
types), `broker-funnel-link` (lines), `crm-removal` (two manifest
lines). Nothing weakened, skipped or deleted.

## Rate research (UAE, commercial property, per mille of sum insured)
Public sources give ranges, not rate cards (no official standard rate
exists; a broker quote gives the real figure):
- Annual premium about 0.1% to 0.5% of insured value for Dubai property
  (insurancehub.ae, "Understanding Dubai Property Insurance Cost").
- SME commercial property 0.15% to 0.4%; warehouse stock or equipment
  0.15% to 0.35% (insurefirst.ae commercial property; related guides).
- An example listing: a free-zone warehouse, AED 5,000,000 insured, from
  AED 8,500 a year, about 1.7 per mille (esanad.com commercial property).
- Terms seen: warehouse fire and perils deductible AED 5,000 each and
  every loss against AED 1,000 for ordinary buildings, with a survey
  within 30 days (an insurer's published property takaful terms hosted
  by Ajman Bank).
- Market direction: Middle East property rates softening 5 to 11% in
  2025 after a 10 to 15% rise following the 2024 floods (Marsh index via
  finews.com; zawya.com).
Searches were summary-level; no figure was read from a full rate manual.
**Demo base rates** (per mille): office 0.85, retail 1.35, warehouse
1.55, light manufacturing 2.10, heavy manufacturing 3.10, then factors
for construction (0.90 to 1.20), emirate, sprinklers 0.85, alarm 0.95,
civil defence certificate (valid 1.0, expired 1.10, none 1.25), claims
(0.95 to 1.50) and the insurer (0.92 to 1.15). Result: typical protected
risks 0.9 to 2.6 per mille overall (tested: the protected concrete Dubai
warehouse is 1.07 per mille, AED 5,351 on AED 5m, inside the ranges
above); unprotected steel-panel heavy risks run higher (up to about 5).
Deductibles AED 500 to 1,500 (offices, shops), 2,500 to 5,000
(warehouses), 7,500 to 15,000 (factories). Machinery breakdown 3.2,
money 3.0, fidelity 4.0, liability 1.2 (scaled by activity), goods in
transit 0.9 per mille of the limit. Minimum premium AED 1,500.

## Presenter's clicks (about 3 minutes)
1. Start screen > "I am a company": show the new "Quote property" link;
   sign in as Noura Al Ketbi. Open **Property**: Harbour's warehouse
   policy (per location, schedule and certificate PDFs).
2. "Ask for a property quotation": choose Factories and warehouses, type
   what the business does, "Use this sample" on the location schedule
   (3 locations; note: Warehouse 14 has no sum insured), untick
   machinery breakdown, gross profit 2,000,000, Send.
3. Sign in as Vikram Menon (manager): Insurance > Property: the request,
   "Prepare the quotation", add three insurers, show per mille, survey
   flag and note, Issue, Share with the company.
4. Company: Property > "Accept this option".
5. Manager: open the quotation > Place with the insurer, cover note,
   Issue the policy number; show the invoice number and expected
   commission; Pay > Premiums shows "Company property".
6. Company: change your policy (add a location: pro-rata working), start
   a water claim with a sample photo.
7. Manager: Renewals (Company property renewals 45 and 30 days), Client
   360 of Harbour.

## Checks
| Check | Result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 (re-run on the final commit) |
| `(cd packages/demo-data && npx vitest run)` | exit 0 |
| web unit gate (`unit-gate.txt` + `broker-property.test.ts`, 208 files) | first run 7 failures, all caused by this work (crm path import, module-level `let`, `left:` key, two manifest lists, link-lines list); fixed; the six affected files plus module-wiring and kernel-registry re-run: 60 of 60 pass. The full 208-file gate was not repeated after the fixes |
| `broker-property.test.ts` | 23 tests: rating (exact AED 5,351 case, factors, range, ineligible, minimum), survey, quotation, request state (unowned lead, task, no repeat), bind and issue, premium invoice, endorsement pro rata (charge, exact credit, date, invoice, apply, take back), seeds and 45/30/15 windows, reader notes |
| `e2e/broker-property.spec.ts` (desktop and phone) | 6 of 6 pass on the final commit (run against the dev server) |
| `E2E_COMPANY=broker E2E_PORT=4482 node scripts/e2e-shard.mjs broker --timeout=45` | 399 passed, 1 skipped, **10 failed**: `broker-assist.spec.ts:36` (2 tests x 2 projects) and `broker-fx1.spec.ts` (3 tests x 2 projects). All of these fail the same way on untouched `claude/broker-int` (checked: built the base, ran both specs, same failures). 24 minutes; `--timeout=45` used |
| `E2E_PORT=4481 node scripts/e2e-shard.mjs golden` | passed (bank golden untouched, no GOLDEN_WRITE) |
| `E2E_PORT=4485 node scripts/e2e-shard.mjs security-controls` | 94 passed, **4 failed**: `broker-portal.spec.ts:105` and `broker-fx4.spec.ts:51`, desktop and phone. Both fail the same way on untouched `claude/broker-int` (fx4 checked on a base build; portal:105 is listed as failing in HANDOVER) |
| `node scripts/e2e-shard.mjs verify` | exit 0 (the spec is in `e2e/shards.d/broker-property.json`) |
| Merge | `origin/claude/broker-int` merged: already up to date |

Review finding handled: the quotation page now applies the own-book rule
like the other property pages. Reducers do not check the seat (they have
no seat-to-record context in this codebase); the pages and the read-only
flag enforce it. This is an open gap.


## Left open
- A prospect (not yet a client) who asks on the public page cannot sign
  in to accept; staff turn the prospect into a client first (not built).
- Credits from a lower sum are recorded as credit lines on the policy
  with no premium-book credit note; only charges raise an invoice.
- Property invoices appear in the premium book and Client 360 path of
  the staff, not on the company's shared Payments page (the company pays
  on its Property page).
- Screenshots in `docs/broker/look/pl2/` (1440x900 and 390x844); phone
  shots are the viewport at the point of interest.
