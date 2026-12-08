# Owner direction, 7 December 2026, 19:05 UTC (broker edition)

Read with BROKER.md. Where they differ, this file wins.

## Individuals and corporates, both
The demo shows how the app treats individuals AND corporates.
- Individuals: a person or a family, with cars and/or health cover;
  eventually every cover is an individual policy.
- Corporates: a company insuring its fleet of cars and/or its staff's
  health in bulk (group medical). Pick one company with both as the
  showcase. Company contacts (HR/admin, fleet manager) use the client
  app for their company; they never see employees' medical details.
- Names and premiums must look realistic for the UAE (fictional, with
  "Demo"; market-level prices checked against public sources).

## Lead to policy online (links for now; a mobile app comes later)
1. Marketing: the broker texts a lead on WhatsApp or email ("Would
   you like your policies with us?") with a personal link (campaigns
   page, consent respected).
2. The lead opens the link with no account and fills a form.
   - Motor: upload the registration card, the test certificate and
     the chassis number (read from sample files in the demo); instant
     quotes from several insurers side by side; choose one (never the
     word "approved"); pay (simulated card checkout, "Demo"); the
     policy is issued; the broker already knows price and margin.
   - Health: members, ages, visa emirate, salary band; compare plans
     (network, limit, co-pay, maternity, dental, optical); choose, pay.
   - Companies: request a fleet quote (vehicle list) or a group
     medical quote (census); the broker prepares the quotation.
3. Afterwards the client logs in to the client app and finds the
   policy, what it covers, the garage network or the medical network,
   benefits and terms, payments, claims.
The flow is modelled on the best UAE online comparison apps for motor
and for health; never name any app, insurer or provider on screen.

## One system for the broker
The broker finishes everything in this system: sales, CRM, policies,
claims, finance (premiums, insurer remittance, commission, VAT,
ledger), HR and payroll (producer commission into pay), documents.
Build on the existing modules; add what a broker needs.

## Sessions working on it (controller, 19:10 UTC)
PF1 motor online journey and the shared shell (`#/get-quote/...`,
apps/web/src/broker-funnel/link.ts), PF2 health online journey, CO1
company contacts in the client app and company quote requests, CMP1
campaigns with personal links, BK1 insurer remittance, cancellations
and documents expiring, BK2 producer commission into the pay run.

## Owner direction, 19:30 UTC (wins over the above where they differ)
- The demo starts from a start screen with three doors: Customer
  (individuals and families), Company (a company's contacts), and the
  Brokerage (the broker's team). Each opens its own dashboard; all
  share one back end. Links stay for real marketing, but the demo is
  shown from the start screen (EN1).
- Every document is a real attachment: PDF or picture (Emirates ID,
  registration card, test certificate, trade licence, census). The
  system reads and checks it and adds notes that never block (for
  example "This Emirates ID expired on 3 March 2026") (DOC2).
- An assistant chat on all three sides answers from the person's own
  data, e.g. "Which hospitals in Sharjah are covered by my policy?",
  asking a short follow-up (specialty) and then proposing (AI1).
- The demo reader and the demo assistant say plainly that the live
  product uses an AI service; no key is asked of the owner.

## Owner decision, 20:10 UTC: who sees which accounts
- The Sales team manager sees everything, assigns accounts (existing
  clients) to salespeople and shares new leads out among them
  (including leads from the online journeys and campaigns).
- A salesperson (producer or account handler) sees only their own
  leads and clients and what hangs off them: opportunities,
  quotations, renewals, claims, messages, and their Home figures.
- The principal broker sees everything. Finance and back-office seats
  keep their finance views.

## Owner direction, 20:50 UTC: the demo has to be perfect
- "The demo has to be perfect. So don't stop building until that is
  reached." Building and checking continue until every seat's walk is
  clean; nothing is called done on a partial pass.
- Open choices left on defaults until the owner says otherwise:
  company contacts (HR and fleet) both see staff medical and vehicles;
  the bank stays unchanged (its salary-file page keeps its bank names).
- Controller ruling 20:52: insurers pay commission on their statements,
  so premium remittance pays the insurer the full premium collected and
  keeps nothing back (commission is earned and settled once; BK1F).

## Owner direction, about 23:25 UTC: handover to another account
- "Once the current running sub sessions are done don't open new ones.
  Update the handover fully as I will continue from another Claude
  account. Make sure the handover is done perfectly and nothing is
  missed. I don't want to repeat myself there for any reason."
- The full handover: docs/briefs/HANDOVER-NOW.md here, and
  docs/broker/HANDOVER.md on claude/broker-int.

## Owner direction, about 01:00 UTC 8 December: property lines
- Compared with consumer insurance apps: "later our AI will be live of
  course. Arabic is later too. But home insurance, offices, factories are
  needed."
- So the broker edition needs property insurance, built the same way as
  motor and health (online quote for individuals; request and quotation
  for companies; policy, documents, claims, renewals, commission):
  1. Home insurance for individuals (building and/or contents, owner or
     tenant, emirate, sum insured, optional cover such as personal
     belongings away from home, domestic helper).
  2. Commercial property for companies: offices and shops (property all
     risks, contents, business interruption, money, fidelity, public
     liability), and factories and warehouses (property all risks with
     stock and machinery, machinery breakdown, fire and allied perils,
     business interruption). Request with an asset or location list,
     multi-insurer quotation by the staff, survey note, policy, claims.
- Realistic UAE prices, fictional insurers with "Demo", British spelling,
  never "approved". Live AI and Arabic stay later.

## Owner word on deploy, about 01:00 UTC 8 December
- "Can we deploy after these get green and merge?" Taken as the deploy
  word: deploy once the fixers and builders then running (OB2, FX9, BK4,
  PL1, PL2, FX10) are merged and the full checkpoint is green. New walk
  findings after that are fixed and deployed again only on a new word.
- 01:05 (final order): "Once all these current running sub sessions are
  green and merged, update handover fully, then deploy." Order: merge
  all, full checkpoint green, handover fully updated and pushed, then
  deploy (Render srv-dc3urhajnfac73avp20g via claude/quirky-wozniak-b7xkvr).

## 8 December, after 01:30 (controller notes)

- ~01:30 owner: complained of a 30-minute stall (never block on one long command).
- ~02:20 owner: asked for a better two-page client PDF; then "pdf is good but the logo doesnt follow mubinflow.ae" (restyled to the site's wordmark, colours, Montserrat). Contact details for the closing panel still to come from the owner.
- ~03:00 owner: asked for video prompts (3-minute launch trailer; two 3-minute scenario films: individual health as a broker-generated lead, corporate fleet where the company approaches the broker; whole process; male British voice-over; 16:9; for Fable 5.2 on another account).
- 03:39 deploy started (Render dep-dcbnnpjrjlhs73c3k8b0, commit 58e0daba1), per the 01:05 deploy word, after all sessions merged, checkpoint green and the handover updated.
