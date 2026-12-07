# Broker edition: phases and assignments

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

Exit: F0a and F0b merged into broker-main, typecheck and golden green.

## Phase 1: feature builders (parallel, once phase 0 is merged)

| ID | Model | Owner features |
|---|---|---|
| W1 | Sonnet | Client 360: one profile with contact, household or company tree, beneficiaries and dependants, vehicles, all policies, claims, the message timeline, consent, past-due banner, cross-sell flags. |
| W2 | Haiku | Renewals: 45/30/15-day reminder schedule per policy and channel, reminder log, lapse list, vehicle registration deadline. |
| W3 | Sonnet | Pipeline: broker stages (lead intake, risk assessment, insurer submission, quote comparison, binding, issuance); bind and issue from an accepted quotation; insurance certificate and invoice on payment. |
| W12 | Sonnet | QUOTATION BUILDER (owner's request): see the section below. |
| W4 | Haiku | Documents and onboarding: scan a sample registration card, Emirates ID or licence into fields with confidence for the handler to confirm; intake questionnaire, welcome pack and document requests sent when a prospect moves forward. |
| W5 | Haiku | Communications: one timeline of calls, SMS, email and WhatsApp per client; call log with recording consent; quote shared and accepted in chat; message templates. |
| W6 | Haiku | Claims and pre-approvals: motor claims, medical reimbursement claims and pre-authorisation requests with the TPA, follow-up log, status the handler can tell the client. |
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
