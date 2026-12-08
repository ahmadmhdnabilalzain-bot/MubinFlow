STATUS: DONE

# PL1: home insurance for individuals

Branch `claude/broker-pl1` from `claude/broker-int` (762a86f8c; the merge
of origin/claude/broker-int before the last checks was a no-op). No
sub-agents, no pull request, no deploy. The bank is unchanged (no bank
file touched; the golden shard is byte-identical, never written).
Screenshots: `docs/broker/look/pl1/` (`d-` 1440x900, `m-` 390x844, 40
files, looked at).

## What was built

1. **Public journey** `#/get-quote/home` (open link, and personal links
   from campaigns). Steps: About you (no account), Your home (address,
   emirate, apartment or villa, owner or tenant, size, year built,
   security features), What to cover (building for villa owners,
   contents, personal belongings away from home, domestic helpers,
   third-party liability, optional accidental damage and a larger rent
   and hotel limit; suggested sums from the size), Your papers (title
   deed for an owner, tenancy contract for a tenant, read by the
   document reader with non-blocking notes), Quotes (four Demo insurers
   side by side: excess, single-item limit, accidental damage included or
   extra, rent and hotel limit; badges only from strictly better figures;
   "Why this price"), Review and pay ("Pay by card (Demo)" or a payment
   link; terms in plain words and a tick), Done (policy issued at once,
   SAMPLE schedule and certificate through `src/pdf`, "Set up your app").
   "Home" is offered on the start screen's customer door, in the quote
   links page for staff, in campaigns' line choice (line "home" with
   results), and in the
   assistant's "no home policy" answer.
2. **Customer app**: My cover shows the home policy (the home, each cover
   with its sum insured, excess lines, terms in plain words: covered, what
   you pay, if something happens, not covered; no cards, no network).
   Documents (policy schedule) and Payments (paid invoice) read the same
   book. "Start a home claim" under Claims: water damage, theft, fire,
   accidental damage, what happened, a day not after today, photos (file
   names only, or "Add sample photos (Demo)"); the claim is listed with
   its number and status and gives the handler a task. The assistant
   answers "Is my laptop covered outside home?" (personal belongings
   cover and the item limit), "What is my excess?" and "When does my home
   policy end?" (plain dates), and points a client with no home policy to
   the quote.
3. **Staff side**: the online lead (source "Online quote", offer type
   "home") and its opportunity have no owner, so they land in the sales
   team manager's "New leads to assign"; the story's tasks wait with the
   manager (OB1). Opportunity, proposal form, panel quotation, accepted
   quotation, placement, policy number (`PN-HOM-2026-0001`), premium
   invoice and receipt once in the premium book (cash flow by line has a
   "Home" row), Client 360 (clients list, policy page "Home insurance"),
   Home dashboard figures, insurer accounts and cancellation use the
   insurer's home commission rate. Renewals at 45, 30 and 15 days show
   the seeded policies (reminder states set).
4. **Seeded existing home policies** (fictional) for five existing
   clients: cli-026, cli-041, cli-036 (ending in 12, 26 and 42 days: one
   in each renewal window), cli-016 and cli-053 (far ahead, so the
   start-screen customers' next-renewal answers do not change). Each has
   a paid invoice `INV-2026-H000n`, its payment and a policy schedule.

## Where the seed lives, and the pinned figures

The data set itself (`packages/demo-data/src/broker/book.ts` and every
test that reads it) is **untouched**: 117 policies, its invoices, expected
commissions and statements. The seeds are added after it, by
`broker/home-seed.ts` (pure), and only the app's one-segment barrel
`@payroll/demo-data/broker-book` returns the book with the seeds. The
commission module, campaigns, comms, docs and the other modules that read
`broker/book` directly are untouched. No seed starts in the statement
month and none is a commission or statement line. A unit test proves the
statements, expected commissions and every other invoice are `toEqual` the
data set's own, and that the late-invoice count is unchanged. Pinned
figures kept: overdue AED 45,659.25 across 6 invoices, commission on
statements 12,315.18, expected 12,304.38, splits 11,611.38, VAT 620.22.

Counts that **do** change because the line now exists (assertions
updated, each was a count of the whole book, nothing weakened): policies
in force 82 to 87; renewals due in 15, 30, 45 days 7, 15, 23 to 8, 17,
26; in-force net premium 216,636,900 to 218,058,206 fils; the premium
book's cash flow by line has a third "Home" row; quote lines list
"home"; the CRM broker template has six offer types. `DEMO-SCRIPT.md`
quotes the old counts (82 policies, 7/15/23, AED 2,167,906.52 on Home):
the controller refreshes it.

## Price research (typical current UAE home insurance, fictional rates set to fall in range)

Public guides and insurer pages, read 8 December 2026:
- Contents rate of thumb about 0.30% to 0.50% of contents value a year;
  personal belongings about 0.9% to 1.5%; building about 0.05% to 0.10%
  of rebuild value; excess typically contents AED 250, building
  AED 1,000; domestic helper cover usually an optional add-on of about
  AED 100 and up.
- An insurer's published table: contents up to AED 75,000 from AED 390
  (apartment) and 325 (villa); AED 150,001 to 250,000 about AED 826
  (apartment) and 688 (villa). A rented 2-bedroom apartment: about
  AED 1,000 a year for AED 200,000 of contents. Entry price: contents
  cover from AED 25,000 at about AED 50 plus VAT. Building cover about
  AED 1,000 a year per AED 1,000,000 of rebuild value.
- Apartment owners usually leave the building to the owners'
  association; tenants insure contents, the landlord the building.
- Sources: https://servicemarket.com/en/blog?p=148 ,
  https://www.policybazaar.ae/home-insurance/articles/what-is-the-cost-of-home-insurance-in-uae.md ,
  https://insurancemarket.ae/home-insurance/faq/ ,
  https://insurancemarket.ae/contents-insurance/ ,
  https://www.dubizzle.com/blog/property/home-insurance-dubai/ ,
  https://www.propertyfinder.ae/blog/home-insurance-dubai/ ,
  https://www.shory.com/home-insurance/blog/home-insurance-the-definitive-guide-for-uae-tenants-homeowners/
  (some pages are dated; treat as ranges, not quotes; no brand named in
  the product).

Demo rates (`packages/demo-data/src/broker/home-online.ts`, annual total
with 5% VAT, four Demo insurers lowest to highest): rented Dubai
apartment, AED 120,000 contents: 479 to 605; AED 200,000 contents: 798 to
1,008; AED 90,000 contents plus AED 15,000 belongings: 532 to 690; villa,
AED 2,000,000 rebuild plus AED 300,000 contents: 2,718 to 3,617; villa
AED 1,600,000 plus 250,000 plus 20,000 plus a helper: 2,609 to 3,452.
Rates: contents 0.38% to 0.48% (least AED 300 to 360), building 0.06% to
0.09% (least AED 800 to 1,000), belongings 1.1% to 1.5%, helper AED 120 to
180, liability AED 110 to 320 by limit; emirate factor, villa contents
+8%, building age (+5% from 6 years, +15% from 16), security discount
(alarm 4%, guard 3%, CCTV 3%, smoke 2%, at most 8%). Broker commission on
home 13% to 16% (data, used by insurer accounts and cancellation).
Unit tests keep every figure in these ranges.

## Tests added

- `tests/unit/broker-funnel-home.test.ts` (28): pricing ranges, minimums,
  VAT half up, factors, differences between insurers, badges, limits and
  rules, the form, the sale, the slice (drafts once, sale, claim),
  the CRM story (lead owner empty, offer type, issued placement,
  invoice line "home", idempotence), the book overlay, the seeds and
  the pinned books, renewal windows, the reader on deed and contract
  (expired, other name, other size, other emirate), the assistant.
- `e2e/broker-home-journey.spec.ts` (5 tests, desktop and phone, 10
  runs; shard list `e2e/shards.d/broker-home-journey.json`): the whole
  journey to the staff story, tenant rule and reader notes, a seeded
  client's cover and assistant, staff pages, the bank.
- Updated counts: `home-broker-model`, `broker-assist`, `broker-premiums`,
  `broker-funnel-link`, `crm-broker-seed`; manifest and boundaries
  entries; `docs/specs/module-inventory-map.md` row `broker-home-funnel`.

## Files outside the module (shared)

demo-data: `types.ts` (PolicyKind "home", CommissionLine "home",
`CoverLine`, `HomeDetails`), `selectors.ts`, `commissions.ts`,
`broker-book.ts`, `broker-commission.ts`. Web: broker-portal (scope,
cover, claims, My cover), broker-clients, broker-premiums, broker-client,
broker-assist, broker-insights, broker-renewals source, broker-campaigns
words, start, b3 links, `broker-funnel/{link,Journey,Unfinished,words}`,
`broker-docread` (title deed and tenancy contract: kinds, fields, samples,
checks), crm (`broker-health.ts`, audit, numbering: the same story with
offer type "home"), `packages/contract` (offer type "home"), home facts.
For PL2: the shared line list is `QUOTE_LINES` (link.ts, b3/links.ts);
the reader kinds are in `broker-docread/kinds.ts`.

## Presenter's clicks (about 3 minutes)

1. Start screen, "I am a client", "New visitor": "Get a home quote" (or
   open `#/get-quote/home`).
2. About you: name, email, mobile. Your home: villa, I own it, 320 sq m,
   2017, tick "Burglar alarm". What to cover: tick building (1,600,000),
   contents (250,000), belongings (20,000). Continue.
3. Your papers: "Use this sample" (title deed read, no notes); optionally
   try the "other name" deed: note, still goes on. "Go to the quotes".
4. Four insurers: point at excess, item limit, accidental damage,
   "Why this price" on Sadaf. "Choose this quote", tick, "Pay AED ...".
5. Done: policy `PN-HOM-2026-0001`, schedule and certificate (SAMPLE),
   "Set up your app" (password, code 482913, sign in).
6. My cover: sums, excess, plain terms. Claims: "Home: water, theft,
   fire or damage", describe, sample photos, send. Ask: "Is my laptop
   covered outside home?".
7. Sign in as Vikram Menon (sales team manager): Leads, "New leads to
   assign" has the lead; Premium book cash flow by line "Home";
   Renewals shows the three home policies; Client 360 of Joanna Zaman.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 (max 80) |
| `pnpm -r typecheck` | exit 0 |
| `(cd packages/demo-data && npx vitest run)` | exit 0: 96 files, 945 tests |
| unit gate (`unit-gate.txt`, 207 files) plus `broker-funnel-home` | 208 files, 2,742 tests; after the last run one manifest entry (crm-removal) was added and `crm-removal` re-run alone: 9 passed. Exit 0 for the whole gate was not re-run after that one-line manifest entry |
| `E2E_COMPANY=broker E2E_PORT=4482 node scripts/e2e-shard.mjs broker --timeout=45` (slow machine, so `--timeout=45`) | exit 1: 401 passed, 1 skipped, 10 failed, **none mine**: `broker-fx1.spec.ts` lines 64, 96, 197 (known on clean `claude/broker-int`, see FX2 and FX7) and `broker-assist.spec.ts:36` "Faisal Barakat: hospitals in Sharjah, then Children" (fails the same on a clean build of `claude/broker-int`, checked in a worktree). My `broker-home-journey` spec: 10 of 10 passed in this shard |
| `E2E_PORT=4481 node scripts/e2e-shard.mjs golden` | exit 0: 2 passed, never written |
| `E2E_PORT=4485 node scripts/e2e-shard.mjs security-controls` | exit 1: 94 passed, 4 failed: `broker-portal.spec.ts:105` (known) and `broker-fx4.spec.ts:51` (both fail the same on a clean `claude/broker-int`) |
| `node scripts/e2e-shard.mjs verify` | exit 0 |


## Left open

- The claims desk does not receive home claims; the handler gets a task
  and the app shows the claim as received. Home claims are not in the
  assistant's "claim status" answer.
- The home commission is in the insurer accounts and cancellation maths;
  it is not a line on the commission module's reconciled statements (those
  read the data set, which must not move).
- The customer dashboard's "Get a new quote" tile still opens motor only
  (a seventh tile made `broker-fx4`'s phone check worse; the start screen
  and assistant offer Home).
- Campaigns have the line "home" but no home goal preset.
- Arabic is parked (home words are English).
