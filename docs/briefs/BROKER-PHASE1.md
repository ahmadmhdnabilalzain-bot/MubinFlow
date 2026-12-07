# Broker edition, phase 1: builder brief

Read docs/briefs/WORKER-RULES.md, docs/briefs/BROKER.md and
docs/briefs/BROKER-PLAN.md first, then the common rules below, then
YOUR section. Gap maps (read the ones your section names):
`git show origin/claude/broker-g1:docs/broker/gaps/G1.md` (G1 to G4).

## Common rules for every phase 1 builder

Start:

    git fetch origin claude/broker-main claude/broker-f0a \
      claude/broker-f0b claude/broker-w12a claude/broker-w13c
    git checkout -B claude/broker-<ID> origin/claude/broker-main
    git merge --no-edit origin/claude/broker-f0a origin/claude/broker-f0b
    pnpm install --frozen-lockfile

- F0a gives the broker sector, company, staff and the sector gate.
  F0b gives the data set (packages/demo-data/src/broker/, contract in
  docs/broker/DATA.md once written; types.ts first). Both are still
  being finished: merge them again (`git fetch` then `git merge
  --no-edit origin/claude/broker-f0a origin/claude/broker-f0b`) every
  hour or when you need something new. Once the controller has merged
  them into claude/broker-main, merge origin/claude/broker-main instead.
- Read broker data ONLY through F0b's types and selectors. If you need
  data F0b does not have, add it in a supplement file
  packages/demo-data/src/broker/extra-<ID>.ts (same rules: fictional,
  deterministic, fils) and list it in your report.
- Your module lives in apps/web/src/broker-<name>/ with a manifest
  marked `sectors: ["broker"]`. Copy the structure of
  apps/web/src/commissions. Every item kind, fix kind, audit kind,
  FeatureId and route you add is prefixed `broker-`.
- Shared files (feature-switch/mirror.ts FeatureId union, nav areas,
  label files): append only, in one small separate commit.
- NEVER edit these shared bank engines and seeds (the gap maps show
  why): packages/demo-data/src/recon-match.ts, insurer-commission.ts,
  docread-samples.ts, apps/web/src/docread/fields.ts patterns,
  fleet/reminders.ts, notify/port.ts, the sales METHODS union,
  ledger/accounts.ts, any existing postingsOf, crm/world.ts (only W3
  may change it). Changes to packages/contract enums are additive and
  optional only. Import shared helpers; do not fork them.
- Any posting hook you register returns [] unless the tenant sector
  is broker.
- Arabic is parked by the owner: write no Arabic. If a test needs an
  Arabic entry, use the project's existing fallback and say so.
- Money: a client (the new client seat, W15) must never see the
  broker's commission, fees received from insurers, producer splits
  or any staff or pay data. If your page could be shown to a client,
  say which parts are safe in your report.
- Checks and report: as in BROKER.md. Report file
  docs/broker/reports/<ID>.md.

## W1 Client 360 (Sonnet). Gap map: G1.
Route `#/broker/clients` (list with search and filters: line, producer,
renewal due, past due) and `#/broker/clients/<id>`. One profile:
contact details and preferred channel; household tree (head, spouse,
children, beneficiaries and dependants) or company tree (company,
contacts, staff covered); vehicles; every policy with status and end
date; claims (motor and medical) with status; the message timeline
(read F0b messages; W5 builds the full timeline, you show the latest
five and link to it); consents; documents; a past-due banner when any
premium is overdue; cross-sell flags (motor without medical and the
reverse). Reuse by import: crm bits (Face, Tabs, Page, Panel,
Figures), TimelinePanel, AttachmentsPanel. Every row opens its own
page (policy, claim, vehicle, quotation).

## W2 Renewals (Haiku). Gap maps: G1 (renewals), G4 (fleet reminders).
`#/broker/renewals`: policies ending in the next 90 days, grouped by
45, 30 and 15 days and lapsed; per policy the reminder schedule (45,
30, 15 days, per channel: WhatsApp, SMS, email, simulated) and a
reminder log (sent, channel, day); for motor, the vehicle registration
date beside the policy end; a lapse list. Derived reminders from the
demo clock with stable ids (copy the pattern of fleet/reminders.ts in
a new file; do not edit it). Bell and To-do wiring for the producer.
Each row opens the client (W1) and starts a renewal quotation (W12b
route `#/broker/quotes/new?renew=<policy>`).

## W3 Broker pipeline and issuance (Sonnet). Gap map: G1 (pipeline).
Make the CRM's seed data per company: today crm/world.ts merges the
bank's seed (SEED_COMPANIES, SEED_OPPS...) into every company. The
bank keeps exactly its data (bank golden unchanged); the broker gets
its own seed from F0b opportunities. Add a broker CRM template
(packages/contract/src/crm-templates.ts, additive) with the stages
lead intake, risk assessment, insurer submission, quote comparison,
binding, issued, and the broker's offer types (motor comprehensive,
motor third party, individual medical, family medical, group
medical). The "quote comparison" stage opens the quotation builder
(W12b). Binding and issue: from an accepted quotation, record the
placement with the insurer, issue the policy number, and when the
premium is paid (W9b event or F0b data) produce the insurance
certificate (pdf module, marked SAMPLE) and the invoice. Bank seats
and the bank CRM do not change.

## W4 Documents and onboarding (Haiku). Gap map: G4 (docread).
New sample documents in a new file (registration card, Emirates ID,
driving licence), drawn plainly with "SAMPLE - fictional"; new field
sets and kinds in new files registered additively; a reading lands on
a client or vehicle record after the handler confirms each field
(reuse docread ingest, reader, Review confirm step by import).
Onboarding: when an opportunity reaches binding, an onboarding
checklist appears on the client: intake questionnaire sent, welcome
pack sent, documents requested (each simulated, logged, with what is
still missing).

## W5 Communications (Haiku). Gap map: G4 (messaging), G1 (activities).
`#/broker/clients/<id>/messages` and a broker inbox: one timeline of
calls, SMS, email and WhatsApp (F0b messages): channel, direction,
time, one-line summary; calls show duration and whether recording
consent was given; a quote shared and accepted in chat shows as such.
Message templates (renewal reminder, documents needed, claim update).
A "Demo: messages are simulated" line. Do not change notify/port.ts.

## W6 Medical claims and pre-approvals (Haiku).
`#/broker/medical-claims`: reimbursement claims and pre-authorisation
requests with the TPA (F0b), status history, follow-up log, and a
one-line status the handler can read to the client. W14 adds insurer
follow-up timers to these; expose your claim list and status in a
pure selector W14 can read.

## W7 Group medical (Sonnet).
`#/broker/group-medical`: per company client, the census (members,
dependants, age band, Emirates ID and visa dates); bulk census upload
(CSV, reuse the dataimport pattern), validated with clear errors;
additions (new joiner, newborn) and deletions (leaver) as
endorsements with the pro-rata premium worked out by the engine and
every step shown; endorsement history; members whose cover or visa
deadline is near (name the emirate, no authority name, no fines).

## W8 Fleet (Haiku). Gap map: G4 (fleet).
`#/broker/fleets`: vehicles grouped under a company or family client
(kind `broker-vehicle`, never `vehicle`), each with its policy; a
multi-car discount rule (plain, tested) shown on the group; renew the
whole fleet in one step (creates one renewal quotation for all).

## W9a Commissions and reconciliation (Sonnet). Gap map: G3.
`#/broker/commissions`: expected commission per policy (premium times
the insurer's rate for the line, from F0b), insurer statements for
October, reconciliation through an adapter to the pure reconcile()
engine in recon-match.ts (import it, never edit it): matched, wrong
rate, missing policy, clawback on cancellation; resolve with a
sign-off. Producer splits (agency, producer, team shares summing
exactly, remainder to the agency) and producer statements. 5% VAT on
brokerage income (commission and fees), shown on the broker's own
invoices to insurers, in a broker chart of accounts in its own file.

## W9b Premiums, payment links and accounts (Sonnet). Gap map: G2.
`#/broker/premiums`: premium invoices per policy, payments, instalment
plans, past-due list (also exposed as a selector for W1's banner and
W2's renewal list); payment links from a simulated provider behind one
interface ("Demo: payment links", "card, wallet or instalments"); a
paid link creates the receipt. Policy events (issue, endorse, cancel,
renew) post broker journals through a broker posting hook (returns []
unless broker); cancellation raises a credit note. Cash flow by line
of business as a broker report reading broker records only.

## W10 Dashboards and scoring (Sonnet). Gap map: G3 (insights).
`#/broker/insights`: book of business by line and insurer and its
growth, insurer profitability (commission against claims and effort),
retention rate, cash flow by line (read W9b's selector when merged,
F0b data until then); lead scoring (plain, explained factors: line,
source, response time, household size, existing policies); churn risk
on renewals (past due, claims, price change, no contact); the
cross-sell list. Every figure explains itself in the explain drawer.

## W11 Audit and consent (Haiku). Gap map: G4 (audit).
`#/broker/compliance`: timestamped activity log for broker records
(broker-prefixed audit kinds), consent records per client (marketing,
call recording, data sharing: given, when, channel, withdrawn),
document store per client (read F0b documents), and the second step
at sign-in shown as on for broker seats (reuse second-step). No
compliance claims in any text.

## W12b Quotation builder screens (Sonnet).
Merge origin/claude/broker-w12a too. Build the screens on W12a's pure
logic, with an adapter from F0b's rating facts to W12a's input types:
`#/broker/quotes` (list), `#/broker/quotes/new` (from a client, or a
renewal with ?renew=<policy>), `#/broker/quotes/<id>`. Follow the W12
section of BROKER-PLAN.md: risk entry (vehicle from the record or
scanned card; people from the household or census), the insurer
panel's results side by side with add-ons, pick up to three, mark
recommended, broker fee, subtotal, VAT, total, the printable
quotation (pdf module), share by email or WhatsApp (simulated),
versions, client acceptance moving the opportunity to binding (W3),
saved templates. Phone first: a producer quotes from a phone.

## W13a Motor claims: client intake, rules, garage repair (Sonnet).
Merge origin/claude/broker-w13c too and build on its logic. See the
W13 section of BROKER-PLAN.md, parts 1, 2 and scenario A. The client
intake form is a component the client portal (W15b) embeds and that a
WhatsApp link (simulated) opens; the broker sees the same claim at
`#/broker/motor-claims/<id>`.

## W13b Motor claims: reimbursement and total loss (Sonnet).
Merge origin/claude/broker-w13c too. Scenarios B and C of the W13
section, on W13c's logic, in the same broker-motorclaims screens as
W13a (agree file ownership by keeping your scenario screens in
apps/web/src/broker-motorclaims/reimburse/ and .../total-loss/).

## W14 Insurer communication and follow-up (Sonnet).
Merge origin/claude/broker-w13c too. Part 3 of the W13 section for
motor and medical claims: one-press dispatch from templates with the
documents attached (simulated), the claims inbox matching replies by
reference (W13c matchReply) with a "to file" list, follow-up timers
per insurer from the demo clock with polite follow-ups and red flags.

## W15a Client seat, account invite and portal shell (Sonnet).
OWNER'S REQUEST: the broker's own clients use the app. Add a new seat,
"client" (shown as "Client"), that only exists for the broker sector.
After a client pays (F0b premiums or W9b), the broker presses "Send
app invite" on the client's page; the client opens the invite
(simulated link) and sets up sign-in (demo: choose a password, second
step), then signs in. Demo sign-in: the seat switcher offers "Client"
for the broker company, signed in as one fictional client household
head (choose one with motor and family medical cover). The client's
app shows ONLY client buttons: Home, My cover, Claims, Payments,
Documents, Messages, Profile. Access rules in one place, with
security tests: a client sees only their own household's records;
never another client, staff, HR, pay, the broker's commission, fees
from insurers, producer splits, or any broker back-office page; every
broker route refuses the client seat. The existing link walk and
money-leak walks must include the client seat for the broker (add it
to their role lists only through the broker setting F0a provides, so
the bank runs are unchanged).

## W15b Client portal pages (Sonnet).
Merge origin/claude/broker-f0a, -f0b and (when pushed) -w15a. Build
the client's pages inside W15a's shell, phone first:
- Home: my policies at a glance, renewal due, payment due, open claim.
- My cover: each policy with its benefits and limits, excess, add-ons,
  and the terms and conditions (a fictional summary marked SAMPLE,
  never real insurer wording); a digital insurance card per insured
  person or vehicle (marked SAMPLE).
- My network (medical): hospitals, clinics and pharmacies in my plan's
  network tier, filtered by emirate and specialty, with direct billing
  or reimbursement shown; (motor) repair type and the insurer's
  network garages near me.
- Claims: start a motor claim (embed W13a's intake component when
  merged; a placeholder that names it until then) or a medical
  reimbursement; see my claims' status.
- Payments: what is due, pay by link (W9b, simulated), instalments.
- Documents: certificates, policy schedules, invoices to download.
- Messages: my conversation with my account handler.
Never show commission, fees from insurers, staff or pay.
