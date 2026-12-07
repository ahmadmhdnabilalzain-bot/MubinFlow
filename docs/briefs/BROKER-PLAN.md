# Broker edition: phases and assignments

## Owner decisions (7 December, binding)

- The demo is for an insurance broker, shown tomorrow. The demo must
  NOT be about the bank any more: Sahra Demo Insurance Brokers is the
  default company of the deployed site; every staff member, position,
  department, goal, letter and figure a client sees reads as a UAE
  broker. The bank stays inside the code only as the existing test
  suite's fixture (pinned in the Playwright setup), reachable by a
  direct link, never shown to the client.
- No freeze and no deadline: work continues until the owner says
  stop. Deploy only on the owner's word.
- The broker's own clients get the app too (owner, 7 December): a
  client seat with only client buttons, an account invite after
  payment, and their cover, network, benefits and terms (W15a, W15b).
- Order of work: what the broker sees first lands first: the de-bank
  pass on Home, People, Pay and Hiring, then the quotation builder,
  client 360, motor claims, renewals and commissions.

Integration line: `claude/broker-main` (from the live commit
de01a90bc). Shared brief: docs/briefs/BROKER.md. Reports:
docs/broker/reports/<ID>.md on each session's branch.

## Phase 0: foundation and gap maps (parallel, now)

| ID | Model | Branch | Task |
|---|---|---|---|
| F0a | Sonnet | claude/broker-f0a | Broker sector and demo company: sector profile, tenant layer, company identity, module defaults (broker modules on for broker only), the company switch and a direct demo link, broker words. No data. |
| F0b | Sonnet | claude/broker-f0b | Broker data set in packages/demo-data (own files, own import paths): types first, then fictional insurers, TPAs, hospital networks, clients (individuals, households, companies), vehicles and fleets, group medical members and dependants, policies (motor comprehensive and third party, individual medical, group medical), quotes, claims and pre-approvals, renewals across 90 days, premiums and instalments, commissions and insurer statements, messages (call, SMS, email, WhatsApp), consents, documents. Selectors and a data contract doc docs/broker/DATA.md. |
| G1 | Haiku | claude/broker-g1 | Gap map: crm module against the CRM and sales features. |
| G2 | Haiku | claude/broker-g2 | Gap map: sales, billing, einvoice, ledger, payables, postings against billing, premiums, payment links, VAT, policy sync. |
| G3 | Haiku | claude/broker-g3 | Gap map: commissions, recon, bankfeed, insights, reports against commission reconciliation, producer splits and dashboards. |
| G4 | Haiku | claude/broker-g4 | Gap map: fleet, docread, messaging-channel, notice-channels, demo-connectors, esign-provider, pdf, audit, sso, second-step, residency, emirati against scanning, messaging, fleet, consent, audit, MFA, visa-linked tracking. |

| D0a | Sonnet | claude/broker-d0a | Audit: bank-specific content in packages/demo-data, by area, with the broker version each needs. |
| D0b | Haiku | claude/broker-d0b | Audit: bank wording hard-coded in apps/web/src. |
| W12a | Sonnet | claude/broker-w12a | Quotation builder logic: rating, quotation model (no data dependency). |
| W13c | Sonnet | claude/broker-w13c | Motor claims logic: rules banner, routing, payout, checklists, follow-up timers, inbox matching. |

Exit: F0a and F0b merged into broker-main, typecheck and golden green.

## Phase 1b: de-bank fixers (parallel with phase 1, once D0a and D0b land)

One fixer per area from the audits (positions and departments, hiring
and job openings, OKR and goals, appraisal, learning, policies and
letters, intel and governance, desk and Home boards, any module's
hard-coded bank words). Each gives its seeds a broker variant through
the existing per-workforce mechanism, so the bank fixture is unchanged
and the broker reads as a broker.

## Phase 1: feature builders (started early: they merge the phase 0
## branches; full briefs in docs/briefs/BROKER-PHASE1.md)

Phase 1 IDs now: W1, W2, W3, W4, W5, W6, W7, W8, W9a, W9b, W10, W11,
W12b, W13a, W13b, W14, W15a, W15b (W9 split into a and b; W15 is the
client portal).

| ID | Model | Owner features |
|---|---|---|
| W1 | Sonnet | Client 360: one profile with contact, household or company tree, beneficiaries and dependants, vehicles, all policies, claims, the message timeline, consent, past-due banner, cross-sell flags. |
| W2 | Haiku | Renewals: 45/30/15-day reminder schedule per policy and channel, reminder log, lapse list, vehicle registration deadline. |
| W3 | Sonnet | Pipeline: broker stages (lead intake, risk assessment, insurer submission, quote comparison, binding, issuance); bind and issue from an accepted quotation; insurance certificate and invoice on payment. |
| W12 | Sonnet | QUOTATION BUILDER (owner's request): see the section below. |
| W4 | Haiku | Documents and onboarding: scan a sample registration card, Emirates ID or licence into fields with confidence for the handler to confirm; intake questionnaire, welcome pack and document requests sent when a prospect moves forward. |
| W5 | Haiku | Communications: one timeline of calls, SMS, email and WhatsApp per client; call log with recording consent; quote shared and accepted in chat; message templates. |
| W6 | Haiku | MEDICAL claims and pre-approvals: reimbursement claims and pre-authorisation requests with the TPA, follow-up log, status the handler can tell the client. (Motor claims moved to W13.) |
| W13a | Sonnet | MOTOR CLAIMS, intake and garage repair: see the section below (parts 1, 2 and scenario A). |
| W13b | Sonnet | MOTOR CLAIMS, cash reimbursement and total loss: scenarios B and C below. |
| W14 | Sonnet | Insurer communication and follow-up timers for motor AND medical claims: part 3 below. |
| W7 | Sonnet | Group medical: census upload, additions (new joiner, newborn) and deletions (leaver), pro-rata endorsement calculator, Emirates ID and visa-linked cover deadlines. |
| W8 | Haiku | Fleet: vehicles grouped under a company or family, multi-car discount, fleet renewal in one go. |
| W9 | Sonnet | Back office: expected vs received commission per insurer statement and reconciliation, producer splits, 5% VAT on brokerage income, premium billing and past-due, payment links and instalments posting to the ledger, endorsements and cancellations flowing to accounts. |
| W10 | Sonnet | Dashboards and scoring: book growth, insurer profitability, retention, cash flow by line; lead scoring; churn risk on renewals; cross-sell list (motor without medical and the reverse). |
| W11 | Haiku | Audit and consent: timestamped activity log for broker records, consent records, document store per client, second step at sign-in shown for broker seats. |

Builders own their own module folders. Shared files (module registry,
nav, home) are touched in one small commit each; the controller
resolves merge conflicts.

## Phase 2: join and shape (once builders land)

| ID | Model | Task |
|---|---|---|
| J1 | Sonnet | Broker Home for each seat (principal, sales manager, producer, back office) and the nav: what each seat sees first. |
| J2 | Sonnet | Cross-links: every policy, client, claim, quote and statement opens its own page from every list (no dead clicks). |
| X1-Xn | Haiku | Flow and dead-click fixers for whatever the phase 3 runs find. |

## Phase 3: verification (runners, Haiku)

Typecheck, lines, unit shards, every browser shard, link walk in ten
slices (bank and broker), money-leak and blank-page walks for the
broker, bank golden unchanged, a new broker golden text with figure
counts, look scouts at 1440 and 390 for every broker page.

## Phase 4: finish

Controller's own walk of the broker as every seat, fixes, second
run of what the fixes touch, handover, then deploy on the owner's
word.

## W12: the quotation builder (owner's request, 7 December)

One builder for both lines, used by producers every day.

1. Start from a client (or a new prospect) and the risk: a vehicle
   (from the client's record or a scanned registration card) or the
   people to cover (one person, a family, or a company census).
2. Motor: cover type (comprehensive or third party), vehicle value,
   use, driver age and years without a claim. The sample insurer panel
   (five or six fictional insurers) returns a premium each, worked out
   by a plain, deterministic rating from the data set, with excess and
   add-ons (agency repair, roadside help, replacement car, personal
   accident cover for driver and passengers, GCC cover, off-road
   cover), each marked included, optional with its price, or not
   offered.
3. Medical: emirate, members by age band, and each insurer's plans:
   annual limit, network tier, outpatient co-pay, deductible,
   maternity, dental and optical limits, waiting periods. Premium per
   member by age band, totalled.
4. The producer picks up to three options to present, marks one as
   recommended, adds the broker's fee if any, and sees subtotal, 5%
   VAT and total, all in fils through the engine.
5. The quotation document: a clean side-by-side comparison with the
   broker's details, validity date (from the demo clock), notes and
   terms, printable (the pdf module) and shareable by email or
   WhatsApp (simulated). Versions: editing an issued quotation makes
   v2 and keeps v1.
6. The client accepts an option (recorded with time and channel);
   the quotation moves the opportunity to binding (W3 takes it from
   there).
7. Saved templates ("Family medical", "SME fleet motor") to start
   from.

Before building, read apps/web/src/crm (QuoteEditor.tsx, Quotes.tsx,
QuoteActions.tsx) and apps/web/src/sales/QuoteForm.tsx: reuse what
fits, do not fork it for the bank.

## W13 and W14: motor claims (owner's request, 7 December)

Every police, licensing, garage, insurer and email element is
SIMULATED with fictional data. Language: never "approved workshop"
(say "insurer's network garage"); never "approved" anywhere. Name the
document ("police accident report", "vehicle cancellation
certificate") but no police or licensing authority name or logo, and
no claim of a link to any government system.

### 1. Claims intake for the client (W13a)
A guided claims form the client opens from a link (sent by WhatsApp,
simulated) or the portal, on a phone first:
- Police report reader (simulated): from a SAMPLE report it reads the
  accident date, report number, plate and the fault slip colour, and
  the handler confirms each field. Fault colours are labels in one
  config table (green, red, white) with the meaning shown beside each;
  the owner confirms the meanings before any client sees them.
- Guided photos: front, rear, each side, the damaged area close up,
  odometer; each with its time; the form says which are still missing.
- Policy rules banner, shown to client and broker as soon as the
  policy is linked: repair type (agency repair or the insurer's
  network garage), excess amount and whether it applies given the
  fault, and whether replacement car and roadside help are covered.

### 2. Routing (W13a decides the scenario; W13a and W13b build them)
On submit the claim is routed by plain, tested rules to one of:
- A, garage repair (W13a): the insurer's garages for that policy tier
  (agency or not) near the client's emirate, sorted by distance in the
  sample data; request a recovery truck or pick a garage slot (garage
  and insurer notified, simulated); milestone tracker: surveyor
  inspection, repair order (LPO) issued, parts ordered, in repair,
  ready for collection; each step sends the client a WhatsApp update
  (simulated).
- B, cash reimbursement (W13b): eligibility check first from the
  policy terms (is self-repair or cash settlement allowed, was the
  insurer's agreement needed first); a checklist that blocks submit
  until every document is in (police report, original tax invoices,
  proof of payment, before and after photos, IBAN certificate); then
  one claim packet (PDF through the pdf module) sent to the insurer's
  claims desk with a tracking reference.
- C, total loss (W13b): payout calculator (insured value, less the
  policy's depreciation for the vehicle's age, less excess; every step
  shown, fils through the engine); checklist: finance company
  clearance letter if financed, vehicle cancellation or transfer
  certificate, spare keys handed over; when marked settled, a
  high-priority lead to insure the replacement vehicle, and the unused
  premium of the old policy worked out for refund or transfer.

### 3. Insurer communication and follow-up (W14, motor and medical)
- One-press dispatch: a claim notification to the insurer's claims
  desk from a template, attaching the police report, licence,
  registration card and photos (simulated email or API).
- Claims inbox: a shared claims@ inbox (simulated) where each insurer
  reply is matched to its claim by reference and shown on the claim's
  timeline; unmatched replies wait in a "to file" list.
- Follow-up timers: per insurer, a target for each step (for example
  24 hours to register a claim, 48 hours to issue a repair order),
  read from the demo clock; when a target passes, a polite follow-up
  goes out (simulated) and the claim turns red for a broker to call.
  Targets are settings per insurer, not promises to anyone.
