STATUS: DONE

# PF1: the public motor quote journey (individuals)

Branch `claude/broker-pf1`, from `claude/broker-int`, merged with it again
before the final checks.

## What was built
A prospect opens `#/get-quote/motor` (open link) or `#/get-quote/<token>`
(personal link) on a phone, with no account, and goes through five
screens (progress shown, back works, answers kept on reload):
1. **About you**: name, mobile, email, emirate (a personal token fills
   name, mobile and email from the lead).
2. **Your car**: "Upload registration card (front and back)", "Upload
   test certificate" (SAMPLE files, labelled "SAMPLE - fictional"; they
   fill make, model, trim, year, body type, cylinders, plate, emirate,
   chassis, first registration, test date); a new-car path (dealer
   quotation sample + chassis number); driver date of birth, licence
   country and issue date, years without a claim (optional no-claims
   letter), car value (suggested from body type and age, editable in a
   +/-15% range), private use, agency repair wanted, current insurance end.
   Checks: chassis 17 letters/digits (no I, O, Q), driver 18 to 85, licence
   from 18, years without a claim not above licence years, dates not in
   the future, value range.
3. **Quotes**: one card per Demo panel insurer from the existing rating
   (comprehensive / third party tabs), cheapest first: price with VAT,
   excess, agency or network repair, included add-ons, optional add-ons
   with prices (tick to add: total updates), "Why this price", badges only
   from the figures (lowest price needs a strictly cheaper card; most
   covers a strictly higher count of included add-ons).
4. **Review and pay**: summary, documents received, plain demo terms,
   "Pay by card (Demo)" (test card filled, "Demo: nothing is charged") or
   "Send me a payment link" (the premium module's Demo payment link).
5. **Done**: policy number at once (`PN-MOT-2026-F0001`), SAMPLE
   certificate and receipt PDFs, "Set up your app" (the client invite),
   after which the client signs in and sees the policy, cover, excess,
   add-ons, the garage network and how to start a claim.

Staff side, one story (all from the same action):
- The visitor becomes a CRM lead, source "Online quote" (campaign id kept
  when known). A saved, unpaid quote is listed under **Quotes not
  finished** (`#/broker/online-quotes`, group Sales) and puts a "Follow up
  the unfinished online quote" task on the handler.
- On payment: client created or matched by mobile/email; opportunity won
  (issued); accepted quotation; placement issued and paid (so
  `#/crm/issue` and the premium book show it, invoice `INV-MOT-2026-F0001`
  with its receipt); the handler gets "Check the documents for <policy>"
  due the same day; the follow-up is closed; Home facts, Client 360 and
  the premium book read the new client/policy. The insurer's expected
  commission (its motor rate on net premium) is shown on the Online quotes
  page; it is NOT added to the reconciled commission statements (left
  open below).

## Files
- `apps/web/src/broker-funnel/` (new module `broker-funnel`: link.ts
  [shared contract, verbatim], state.ts, overlay.ts, price.ts, validate.ts,
  days.ts, value.ts, samples.ts, client.ts, complete.ts, commission.ts,
  known.ts, docs.ts, useJourney.ts, Journey.tsx, MotorJourney.tsx,
  Step*.tsx, QuoteCard.tsx, Unfinished.tsx, pages.tsx, words.ts, css).
  `Journey.tsx` switches on the line: motor is built; health, fleet and
  group-medical render a plain "coming soon" panel until PF2 and CO1
  export `HealthJourney`, `FleetRequest`, `GroupMedicalRequest` (wire them
  in `Journey.tsx` when they land on broker-int).
- CRM: `crm/funnel-steps.ts` + two desk actions `broker-funnel-lead` and
  `broker-funnel-paid` (listed in `crm/kernel.expect.ts`), let through for
  a visitor with no seat by name (like the client's own accept); broker
  sector only, idempotent by journey id. Template source "online-quote"
  added to the broker template.
- Small edits: `b3/links.ts` (get-quote private link), `App.tsx` + 
  `shell/LinkNotAvailable.tsx` (bank: plain "This link is not available"),
  `broker-client` (viewer scope, live book, invite page name, "fnc-" ids
  may sign in), `broker-portal/mount.tsx`, `broker-premiums/hooks.ts`,
  `broker-clients/*` (live book), `home/broker/facts.ts`, nav place.
- Tests: `tests/unit/broker-funnel-{link,validate,price,staff}.test.ts`,
  `e2e/broker-funnel.spec.ts` (+ shard `broker-funnel.json`),
  `crm-removal` manifest entries (4, with reasons).
- Screenshots: `docs/broker/look/pf1/` (every step, 1440x900 and 390x844).

## Realism: facts relied on (public sources, no names)
- Comprehensive premium is commonly quoted as roughly 1.5% to 3.2% (some
  sources up to 5%) of the insured value; the rating's 2.4% to 3.6% base
  bands with age, no-claim and vehicle-age factors and per-insurer minimums
  stay in that range for ordinary cars, so no rating input was changed.
- Third party commonly from about AED 450 to 1,800 a year (about 550 to
  750 for a Dubai saloon); the Demo's flat per-body prices (AED 780 to
  1,600) fit. PF1 adds an engine-size scale (3 cylinders or fewer x0.90,
  4 x1.00, 5-6 x1.25, 7+ x1.50) to third party only, in `price.ts`
  (Demo; the engine and Q1's minimums are untouched).
- Typical excess examples are AED 350 to 500; the data's insurer excesses
  are kept.
- Documents asked: registration card, test certificate, licence, Emirates
  ID, previous no-claims letter, dealer quotation for a new car. The
  journey asks for the first, second, a dealer quotation and the optional
  letter; licence and Emirates ID copies are not asked online (the handler
  checks documents after payment). I found no public source on cylinder
  pricing beyond the general statement that larger engines cost more.

## Checks (real results)
- `pnpm -r typecheck`: exit 0 (after fixing a test typing error).
- `pnpm lines`: ok (max 80).
- Unit: 101 files (every test naming broker, crm, module-state, arabic,
  style-rules, rtl-css, boundaries, kernel-registry, tenant, home), 1,410
  passed, 1 skipped, 0 failed (includes crm-removal, crm-boundary,
  kernel-registry, arabic-audit, broker-p1-consistency).
- Browser: `broker-funnel.spec.ts` 10 passed at desktop and phone (journey,
  checks, unknown link, bank has no link, staff side, saved quote).
  `crm-broker-issue.spec.ts` 5 passed; its "bank never shows the page" test
  fails only when run against the broker server (it needs the bank; the
  crm shard runs it correctly).
- Broker shard and golden shard: see the end of this file.

## Presenter script (what to click)
1. Staff (principal broker or producer): Insurance > Sales > Online quotes;
   point at "Quote links" and open "Open link, motor" (or a personal link).
2. Phone view: About you (fill name, mobile, email) > Continue.
3. Your car: tap "Upload registration card (front and back)" and "Upload
   test certificate": the fields fill. Enter date of birth 14 May 1990,
   licence issue 1 June 2010, 3 years without a claim > Continue.
4. Quotes: five insurers, cheapest first; tick an extra and watch the
   total; open "Why this price"; "Choose this quote".
5. Review and pay: tick the terms > "Pay by card (Demo)" > Pay. (Or "Send
   me a payment link" to leave a quote not finished.)
6. Done: policy number, download the SAMPLE certificate; "Set up your
   app": password, code 482913, "Sign in to the app".
7. Client app > My cover: the new policy, excess, add-ons, garage network,
   Claims for how to start one.
8. Back as staff: Sales > Bind and issue (policy issued and paid), Follow-
   ups and calls ("Check the documents for ..."), Clients (the new client),
   Premiums (invoice and receipt), Online quotes (Bought online).

## Controller additions (19:30)
- `#/get-quote/motor` is a plain in-app route, so the start screen's
  Customer door and the dashboard's "Get a new quote" can link to it as is
  (those screens are EN1's).
- Uploads go through one adapter, `broker-funnel/reader.ts` (`READER`,
  today the SAMPLE reading); DOC2's reader was not on broker-int, swap it
  in there.

## Notes and left open
- Security review note: the personal link token is deterministic by the
  owner's contract (no clock, no random). It is a Demo link with fictional
  data and no server; it carries no personal data. A real build would use
  an unguessable, stored token.
- The expected commission is shown, not posted to the commission
  statements (those reconcile fixed data).
- Arabic is parked, as in the other broker modules (English fallback).
- Chosen add-ons appear in the policy's limits text; the client's "My
  cover" add-on table still reads the insurer's own add-on terms.
- Quotes not finished lists journeys; it does not send reminders.
