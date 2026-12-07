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
| `claims.ts` | `buildClaims(...)`: medical reimbursement and pre-authorisation claims |
| `motor-claims.ts` | `buildMotorTerms`, `buildGarages`, `CLAIM_SETTINGS`, `buildMotorClaims` (25 motor claims and the claims inbox), `motorClaimsPastTarget`, `depreciationFor`, `PHOTO_ANGLES` |
| `extras.ts` | `buildRenewals`, `buildAppInvites` |
| `premiums.ts` | `buildPremiums(...)`: invoices, payments, instalment plans, payment links |
| `commissions.ts` | `buildCommissions(...)`: expected commission, October statements |
| `messages.ts`, `documents.ts` | Messages; document metadata |
| `book.ts` | `buildBrokerBook()` joins all blocks into `BrokerBook` |
| `selectors.ts` | The pure selectors below |

## State vocabulary

Every state value is exactly the one in `docs/briefs/BROKER-STATES.md`
(hyphenated). Old underscore names are gone.

| Object | Field | Values used in the data |
|---|---|---|
| Policy | `status` | `live`, `renewal-due` (in force, ends within 45 days), `renewed` (a prior term), `lapsed`, `cancelled`. `placing`, `cover-confirmed`, `issued` exist in the type for the placement flow to set; `IN_FORCE` = live or renewal-due |
| Quote | `status` | `draft`, `issued`, `shared`, `accepted`, `declined`, `expired` (data uses shared, accepted, expired) |
| Invoice | `status` | `invoiced`, `link-sent`, `paid`, `part-paid`, `overdue`, `credited`, `refunded` |
| Motor claim | `status`, `history[].status` | the motor states in the brief |
| Medical claim | same | `submitted`, `received`, `sent-to-tpa`, `tpa-reviewing`, `accepted`, `declined`, `more-information-needed`, `paid`, `authorised`, `closed` |
| Renewal | `RenewalRecord.state` | `reminder-45/30/15`, `renewal-quoted`, `accepted`, `paid`, `lapsed` (`renewed` is the prior-term policy status) |
| Endorsement | `status` | `requested`, `sent-to-insurer`, `confirmed`, `invoiced`, `credited`, `applied`; an invoice exists only once invoiced or credited |
| Commission | `ExpectedCommission.status` | `received` (earlier months), `matched`, `mismatch` (October); `expected`, `on-statement`, `resolved` exist in the type |
| App invite | `AppInvite.state` | `not-sent`, `sent`, `opened`, `account-ready`, `signed-in`, `expired` |

## Motor claims (W13, W14)

- `MotorPolicyTerms` per comprehensive policy (not prior terms, 50):
  repair type (`agency` or `network-garage`, the insurer's network
  garage), excess, whether excess applies at fault only or always,
  replacement car, roadside help, cash settlement allowed, insurer's
  agreement needed first, depreciation by vehicle age (basis points of
  insured value), finance company when financed.
- `Garage` (30, six per motor insurer: one agency and one network
  garage per emirate) with `distanceKm`. `InsurerClaimSettings`
  (`hoursToRegister`, `hoursToIssueRepairOrder`) per motor insurer.
- A motor claim is a `Claim` with `kind: "motor"` and a `motor` block:
  route, police facts (report date and number, plate, fault slip colour
  label), photos taken (the angles present; missing = `PHOTO_ANGLES`
  minus those), documents with a present flag, `atFault` (true for a
  red slip; the colour meanings are for the owner to confirm), excess
  applied, garage and recovery truck, packet reference, total loss
  payout (value, age, depreciation, excess, payout in fils). Milestones
  with times are `history`.
- `InsurerMessage`: the shared claims inbox. A reply quotes the
  insurer's own reference; matched ones carry `claimId`, unmatched
  ones are `to-file`. Selectors `messagesToFile`, `claimMessages`.
- Follow-up targets: `motorClaimsPastTarget(claims, settings, now?)`
  reads the demo clock `BROKER_NOW` (2026-10-27T10:00). A claim in
  `sent-to-insurer` is late once past `hoursToRegister`; a garage claim
  in `registered` or `surveyor-inspection` is late once past
  `hoursToIssueRepairOrder`, counted from `registered`.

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
| `renewalsDue(book, days, today?)` | In-force policies ending in 0..days, soonest first, with `daysLeft` and the renewal `state` (none beyond 45 days) |
| `messagesToFile`, `claimMessages` | Inbox replies to file, and a claim's replies |
| `lapsedPolicies(book)` | Policies whose end passed with no renewal |
| `crossSellGaps(book)` | `needs_medical` (motor, no medical) and `needs_motor` (medical, no motor; adults) per client |
| `clientBalance`, `pastDueByClient(book, today?)` | Outstanding and past-due money per client (instalments counted one by one), biggest first |
| `reconcileStatement(book, insurerId, month?)`, `reconcileAll` | Expected vs received, matched lines, and mismatches of kind `missing_policy`, `wrong_rate`, `clawback`, `not_in_book` |
| `bookOfBusiness(book)` | Live policies by insurer and commission line, totals by line and insurer, annual expected commission |
| `latestConsents(consents, id)` | The answer in force per purpose |

## Names and the demo clock

- Names are unique. Every person in the book (client, company contact,
  group member and prospect) has a full name that no other person has
  (`names.ts`, `PersonNames`). Clients are named first, in id order, so a
  client keeps the name the generator drew for it; a contact, a member or
  a prospect that repeats a name already held gets a reserve variant (the
  same surname with a reserve given name, see `RESERVE_FEMALE` and
  `RESERVE_MALE`). The reserve names are never drawn by the base lists, so
  a renamed person never takes another person's original name. Claiming
  a name draws no random numbers.
- Emails of individuals are built from the name, so they follow the
  rename; two different clients never share an email.
- Nothing is stamped after the demo clock (`BROKER_NOW`, 2026-10-27
  10:00). Today's chats, payments, quote shares and acceptances, claim
  steps and payment links are held before 10:00; a follow-up confirmed on
  the day it was filed is never marked done after today. Hour bounds are
  tightened for today only, so the seeded sequence is unchanged.
- `tests/broker-clock-names.test.ts` pins both rules: every date-time is at
  or before `BROKER_NOW`, every past-event day is not after `BROKER_TODAY`,
  and no two different people share a full name.

Renamed people (id, old name, new name) are listed in
`docs/broker/reports/DN1.md`. Figures do not move: a structural comparison
of the book against the previous generator, with names, times and ids set
aside, finds no difference in any count, amount, status or date, except
name text (an endorsement description and an opportunity note that quote a
prospect's name).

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
- Policies 117: live 59, renewal-due 23, lapsed 8, cancelled 5, renewed
  (prior terms) 22; group 6, motor comprehensive 58, third party 12,
  individual 21, family 20. In-force net premium 216,636,900 fils (AED
  2,166,369.00; 82 policies): motor 51 policies 18,563,800; medical 31
  policies 198,073,100.
- Renewals due: 34 in 90 days; 23 in 45; 15 in 30; 7 in 15. At least four
  end on exactly day 45, 30 and 15 (group policies pol-gm-01/02/03 end at
  45/30/15 days).
- Endorsements 32: addition 16, deletion 11, newborn 2, vehicle change 3;
  pro-rata total 940,471 fils. States: applied 22, sent-to-insurer 3,
  invoiced 3, credited 2, confirmed 2.
- Renewal records 31: reminder-45 6, reminder-30 5, reminder-15 4,
  renewal-quoted 4, accepted 2, paid 2, lapsed 8. App invites 30:
  signed-in 9, opened 6, sent 6, account-ready 3, expired 3, not-sent 3.
- Opportunities 42: lead intake 9, risk assessment 8, insurer submission
  6, quote comparison 8, binding 5, issued 6. Quotes 22 (accepted 11,
  shared 2, expired 9); quote totals 30,401,910 fils.
- Claims 43: motor 25 (garage 11, reimbursement 8, total loss 6),
  medical reimbursement 10, pre-authorisation 8; claimed total
  120,446,000 fils. Motor: 50 policy terms, 30 garages, 42 inbox replies
  (3 to file), 2 claims past target (clm-009, repair order, 88 hours
  over; clm-010, register, 22 hours over), 2 claims with missing photos,
  6 with missing documents, 3 total loss payouts.
- Invoices 127 (premium 95, endorsement 27, broker fee 5): paid 101,
  invoiced 9, overdue 6, part-paid 3, credited 7, link-sent 1; payments
  120; instalment plans 6; payment links 15. Past due: 6 clients,
  4,565,925 fils, biggest cli-053.
- Expected commission records 132 (total 18,319,539 fils; 54 in October;
  received 78, matched 51, mismatch 3).
  October statements: hayat 11 lines 180,282; mizan 2 lines 24,006;
  najma 13 lines 81,155; ofuq 7 lines 102,839; sadaf 14 lines 706,223;
  wahat 7 lines 137,013 (fils). Planted mismatches, one of each: najma
  `missing_policy` and `clawback` (whole commission taken back, not pro
  rata), sadaf `wrong_rate`, hayat `not_in_book` (policy
  UNK-2026-99999M). Wahat, Ofuq and Mizan reconcile to zero.
- Messages 605: WhatsApp 263, call 150, email 140, SMS 52; calls with no
  recording consent 26. Documents 409 (registration 90, Emirates ID 105,
  licence 40, schedule 87, certificate 87).

## Sample motor rating (fictional demo rating)

Each insurer has its own rate (a scale on the shared band table), its own
add-on prices and excess, and its own minimum premium for comprehensive
cover (AED, `MINIMUM_PREMIUM_AED` in `rating.ts`): Najma 1,500, Wahat
1,420, Sadaf 1,640, Ofuq 1,360, Mizan 1,560. A low-value or older car is
priced at the insurer's floor, so the floors differ and the panel never
collapses to one figure (before, every insurer had a 1,500 floor, so a
2015 Mazda 6 read AED 1,575.00 everywhere). Rating is deterministic and
whole fils; none of it is a real insurer's rate. Quotation qt-002 options
(with 5% VAT): Ofuq 1,428.00, Wahat 1,491.00, Najma 1,575.00 (was 1,575.00
three times). The quotation builder shows "Lowest price" only when one
option is cheaper than the rest; options that tie show "Same price".

If you change a seed or a rule these numbers move; update the pins and
this page in the same commit.
