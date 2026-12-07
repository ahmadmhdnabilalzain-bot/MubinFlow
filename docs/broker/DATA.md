# Broker data set: contract (F0b)

All data is FICTIONAL and deterministic. Every insurer, health
administrator (TPA), hospital, company and person is invented; every
company name carries "Demo". Money is whole fils (`Fils`, a bigint,
worked out with the engine's `fils` and `mulDiv`). Dates are ISO text;
the demo's today is `BROKER_TODAY` = 2026-10-27 (Tuesday). Nothing reads
a clock or `Math.random`: each block has its own fixed seed (`SEED` in
`util.ts`, 5101 to 5111) through the package's `rng.ts`.

## How to import

The barrel `index.ts` is frozen. Import by path. The package already
exports `./*` as `./src/*.ts`, so `broker/...` resolves with no change to
`package.json` (the same rule that exports `insurer-commission`):

```ts
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { renewalsDue } from "@payroll/demo-data/broker/selectors";
import type { BrokerBook } from "@payroll/demo-data/broker/types";
```

`buildBrokerBook()` builds a fresh book each call (pure, no module state;
under 1 MB as JSON). Keep your own copy if you read it often. Selectors
take the book as the first argument.

## Files (packages/demo-data/src/broker/)

| File | Holds |
|---|---|
| `types.ts` | Every type; `BROKER_TODAY`, `BROKER_STATEMENT_MONTH`, `BROKER_VAT_BPS` |
| `dates.ts` | Calendar arithmetic without a Date: `toDays`, `fromDays`, `addDays`, `diffDays`, `addYears`, `yearEnd`, `ageOn`, `monthOf` |
| `util.ts` | `vatOf` (5%), `aed`, `bpsOf`, `pick`, `pickWeighted`, `sum`, `aedText`, `SEED` |
| `reference.ts` | `INSURERS`, `TPAS`, `NETWORKS`, `ALL_FACILITIES`, `STAFF_SLOTS`, `SPLIT_BPS` |
| `rating.ts` | `buildRatingFacts()`: motor rating and medical plans per insurer |
| `rating-calc.ts` | The plain rating the data uses: `motorComprehensive`, `motorThirdParty`, `medicalPremium`, `ageBandOf`, `roundAed` |
| `clients.ts` | `buildClients()`: clients, households, consents |
| `vehicles.ts` | `buildVehicles(clients)`: vehicles and two fleets |
| `members.ts` | `GROUP_PLANS`, `buildMembers(plans)`: group medical members |
| `policies.ts` | `buildPolicies(...)`: policies and endorsements |
| `pipeline.ts` | `buildPipeline(...)`: opportunities and quotes |
| `claims.ts` | `buildClaims(...)` |
| `premiums.ts` | `buildPremiums(...)`: invoices, payments, instalment plans, payment links |
| `commissions.ts` | `buildCommissions(...)`: expected commission, October statements |
| `messages.ts`, `documents.ts` | Messages; document metadata |
| `book.ts` | `buildBrokerBook()` joins all blocks into `BrokerBook` |
| `selectors.ts` | The pure selectors below |

## Types (all in `types.ts`)

Staff and reference: `StaffSlot` (PB-01 principal broker/gm, SM-01 sales
manager/manager, PR-01..03 producers and AH-01..02 handlers/employee,
BO-01 finance_officer, BO-02 accountant; F0a builds the people),
`Insurer`, `Tpa`, `HospitalNetwork`, `Facility`, `ContactPoint`.
Clients: `BrokerClient`, `Household`, `ConsentRecord`, `Channel`,
`ConsentPurpose`, `LeadSource`. Vehicles: `Vehicle`, `Fleet`,
`VehicleClass`. Cover: `Policy`, `PolicyKind`, `PolicyStatus`,
`Endorsement`, `GroupMember`, `AgeBand`. Sales: `Opportunity`,
`LeadFacts`, `BrokerStage`, `Quote`, `QuoteOption`. Claims: `Claim`,
`ClaimKind`, `ClaimStatus`, `ClaimStatusEntry`, `ClaimFollowUp`.
Money in: `PremiumInvoice`, `Payment`, `Instalment`, `InstalmentPlan`,
`PaymentLink`. Commission: `ExpectedCommission`, `CommissionSplit`,
`InsurerStatement`, `StatementLine`, `StatementMismatch`. Contact:
`BrokerMessage`, `ClientDocument`. Rating: `MotorRating`, `ValueBand`,
`FactorBand`, `AddOnOffer`, `MedicalPlan`, `BrokerRatingFacts`.
Whole: `BrokerBook`.

Rules worth knowing:
- `Policy.premiumFils` is the NET premium at inception; `vatFils` is 5%
  (half up); `totalFils` = both. Endorsements and the broker fee are
  separate invoices.
- Policy year: `end` = `start` + 1 year - 1 day. A policy with a prior
  term has `renewsPolicyId`; the prior term has status `renewed`, id
  `<id>-prev` and `renewedByPolicyId`. Prior terms have no invoice or
  expected commission (they were settled before the data starts).
- Fleet policies (`pol-mf-01`, `pol-mf-02`) cover all fleet vehicles; the
  Harbour policy's base premium leaves out its last two vans, which are
  added by endorsement.
- Group medical premium = the census at the start of the month (joiners
  excluded); joiners, newborns and leavers this month are endorsements.
- Endorsement `proRataFils` = `annualDeltaFils` x `daysRemaining` /
  `termDays`, engine `mulDiv`, half up; a deletion is a credit (negative).
- Past due is never stored: `InvoiceStatus` is paid, part_paid, open or
  cancelled; `pastDueByClient` works it out against the day.
- Consent: the latest record per purpose is in force.
- Payment links are simulated (`pay.demo.example`); never a live link.
- Messages with `event: quote_shared/quote_accepted` carry `quoteId`.
- Documents are metadata only (`sample: true`); any image is drawn
  later and marked SAMPLE.

## Selectors (`selectors.ts`)

| Selector | Returns |
|---|---|
| `clientProfile(book, id)` | Client, household tree (people, dependants, beneficiaries) or company (members, fleet vehicles), policies held or covered, vehicles, claims, messages newest first, consents in force plus history, documents, balance, cross-sell gaps |
| `renewalsDue(book, days, today?)` | Live policies ending in 0..days, soonest first, with `daysLeft` and `reminderStage` (45, 30, 15 or 0) |
| `lapsedPolicies(book)` | Policies whose end passed with no renewal |
| `crossSellGaps(book)` | `needs_medical` (motor, no medical) and `needs_motor` (medical, no motor; adults) per client |
| `clientBalance`, `pastDueByClient(book, today?)` | Outstanding and past-due money per client (instalments counted one by one), biggest first |
| `reconcileStatement(book, insurerId, month?)`, `reconcileAll` | Expected vs received, matched lines, and mismatches of kind `missing_policy`, `wrong_rate`, `clawback`, `not_in_book` |
| `bookOfBusiness(book)` | Live policies by insurer and commission line, totals by line and insurer, annual expected commission |
| `latestConsents(consents, id)` | The answer in force per purpose |

## Numbers a test can pin (also pinned in `tests/broker-data.test.ts`)

- Reference: 6 insurers (1 takaful), 3 TPAs, 3 networks, 18 facilities
  (Dubai 7, Abu Dhabi 6, Sharjah 5). Rating: 5 motor tables, 15 medical
  plans (3 per medical insurer: Essential, Enhanced, Premier).
- Clients 120: 15 companies, 105 people; 25 households (25 heads, 55
  members), 25 single people. Consents 402. All Emirates IDs fail the
  Luhn check; 105 unique.
- Vehicles 90 (total value 8,114,000.00 AED = 811,400,000 fils); fleets
  of 20 (`flt-harbour`) and 12 (`flt-dunes`).
- Group members 294: cli-001 75, cli-002 66, cli-003 47, cli-004 42,
  cli-005 31, cli-006 33; 16 joiners, 11 leavers this month; 2 newborns.
- Policies 117: live 82, lapsed 8, cancelled 5, renewed (prior terms) 22;
  group 6, motor comprehensive 58, third party 12, individual 21,
  family 20. Live net premium 216,635,500 fils (AED 2,166,355.00): motor
  51 policies 18,562,400; medical 31 policies 198,073,100.
- Renewals due: 34 in 90 days; 23 in 45; 15 in 30; 7 in 15. At least four
  end on exactly day 45, 30 and 15 (group policies pol-gm-01/02/03 end at
  45/30/15 days).
- Endorsements 32: addition 16, deletion 11, newborn 2, vehicle change 3;
  pro-rata total 940,471 fils.
- Opportunities 42: lead intake 9, risk assessment 8, insurer submission
  6, quote comparison 8, binding 5, issued 6. Quotes 22 (accepted 11,
  shared 2, expired 9); quote totals 30,401,910 fils.
- Claims 32: motor 14, medical reimbursement 10, pre-authorisation 8;
  claimed total 54,304,000 fils; 7 open follow-ups are overdue.
- Invoices 132 (premium 95, endorsement 32, broker fee 5); payments 123;
  instalment plans 6; payment links 15. Past due: 6 clients,
  4,560,675 fils, biggest cli-053.
- Expected commission records 132 (total 18,321,699 fils; 54 in October).
  October statements: hayat 11 lines 180,282; mizan 2 lines 24,006;
  najma 13 lines 81,155; ofuq 7 lines 104,589; sadaf 14 lines 706,223;
  wahat 7 lines 137,013 (fils). Planted mismatches, one of each: najma
  `missing_policy` and `clawback` (whole commission taken back, not pro
  rata), sadaf `wrong_rate`, hayat `not_in_book` (policy
  UNK-2026-99999M). Wahat, Ofuq and Mizan reconcile to zero.
- Messages 605: WhatsApp 263, call 150, email 140, SMS 52; calls with no
  recording consent 26. Documents 409 (registration 90, Emirates ID 105,
  licence 40, schedule 87, certificate 87).

If you change a seed or a rule these numbers move; update the pins and
this page in the same commit.
