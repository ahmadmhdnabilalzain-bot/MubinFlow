STATUS: DONE

# PF2: the health journey (individuals and families)

Link `#/get-quote/health` (open link) or `#/get-quote/<token>` (personal
link, name, email and phone prefilled). Outside the shell, no sign-in.

## What was built

- `apps/web/src/broker-funnel/health/` exports `HealthJourney({ link })`.
  Steps: who to cover (me, spouse, children, parents; nationality group;
  visa emirate; salary band; contact), compare plans (one card per plan
  per Demo insurer with the administrator; filter by insurer, level,
  area, maternity; sort by price or limit; compare up to three; "Why
  this price"), health declaration (five yes/no questions), review and
  pay ("Pay by card (Demo)" or payment link), done (issued or "With the
  insurer for review", receipt, SAMPLE member cards, "Set up your app").
- Pricing is pure (`pricing.ts`): age band per member (demo day
  27 Oct 2026), maternity loading for a woman aged 18 to 45 on a plan
  with maternity, emirate factor, VAT 5% half up, integer fils through
  the engine. The reducer recomputes the price from plan and family.
- Plans (`packages/demo-data/src/broker/health-online.ts`): new file,
  4 levels (Basic, Essential, Enhanced, Premier) x 5 Demo insurers = 20
  plans. Lower salary band (up to AED 4,000) sees Basic only; others see
  the three richer levels. No existing plan, policy or figure changed.
- Staff story, one chain through the CRM's own reducers
  (`staff.crm.ts`): lead with source "Online quote" (new source in the
  broker template), follow-up task for an unfinished quote, on payment
  lead converted, opportunity through the stages, proposal form,
  quotation sent and accepted, placement, insurer reply, policy number,
  premium paid (issued placement -> premium invoice and receipt in the
  premium book via PR1's path). A "yes" stops at the placement and makes
  the handler task "Send the declaration to the insurer".
- Book overlay (`book.ts`): the buyer becomes a client with household,
  policy, paid invoice, payment, policy schedule and welcome message, in
  the client app (`useLiveBook`, sign-in scope, invite page) and in
  Client 360, the clients list, premium book and Home (staff side, with
  no money in the overlay because the placement carries it).
- Client app: members, cards, benefits table, network search by emirate
  and specialty, and a new "How to claim and ask for pre-authorisation"
  panel on My cover (medical policies).
- PF1's shell is merged: `HealthJourney` is wired into PF1's
  `broker-funnel/Journey.tsx` for line "health" inside its `<Page>`; my
  temporary route files were dropped in favour of PF1's. My book overlay
  is chained after PF1's `withFunnel*` at the same five places (client
  app, sign-in scope, Client 360, premium book, Home). The staff story
  keeps its own CRM chain (`staff.crm.ts`) because PF1's
  `broker-funnel-lead/paid` actions are motor-shaped; it also attaches
  the new "panel-quotation" gate PF1 added.
- Boundary fix (controller): the funnel no longer imports the crm
  folder. It dispatches plain actions `broker-health-lead` and
  `broker-health-sale` (`health/actions.ts`); the crm owns the steps in
  `src/crm/broker-health.ts` (registered in actions.ts, issue-state.ts,
  audit.ts, kernel.expect.ts, model.ts) and records the ids of each
  sale (`crm.healthLeads`, `crm.healthSales`), which `bfh-buy` reads
  back. No boundary-test change or exception entry. Module inventory
  row added for `broker-health-funnel`.

## Edits to files outside the folder

`b3/links.ts`, `broker-client/{useClientView,viewer,InvitePage}`,
`broker-portal/{mount.tsx,pages/MyCover.tsx,pages/HowToClaim.tsx}`,
`broker-clients/{ClientList,Detail,Messages,Profile}`,
`broker-premiums/hooks.ts`, `home/broker/facts.ts`,
`packages/contract/src/crm-templates.ts` (lead source `online-quote`),
`crm-removal` manifest, `boundaries` allowed list, `e2e/shards.d/broker.json`.

## Realism facts relied on (no names)

- Public basic-plan rate sheets: adult basic premiums near AED 1,000 a
  year for ages 18 to 40, about 1,500 for 41 to 59, and many times that
  at 60 and over; a federal-level basic package is far lower still.
- Basic plans carry a 150,000 annual limit, a restricted network and
  visible co-pay; the Abu Dhabi equivalent has a higher limit.
- Comparison-site ranges: basic family plans from about AED 2,600 a
  year; mid and comprehensive family plans from about AED 8,000 up to
  17,000 and more.
- Hence: Basic 640 (child) to 5,200 (61+) per adult-band; Essential and
  richer tiers scale up; consultation co-pay 20% on Basic to 0% on
  Premier. These are demo figures, not market quotes.

## Checks

- `pnpm -r typecheck`: exit 0. `pnpm lines`: ok.
- demo-data vitest: 96 files, 945 tests passed.
- Unit (broker-*, crm-*, module-state, arabic-audit, arabic-surfaces,
  style-rules, rtl-css, boundaries, kernel-registry, tenant-*,
  wiring-crm): 90 files; two failures (portal word guard: "approv" in
  "pre-approval", now "pre-authorisation"; crm-removal manifest entry)
  fixed and re-run green. My own `broker-funnel-health.test.ts`: 15
  tests (pricing by members, declaration rule, staff side effects).
- `broker-health-journey.spec.ts` desktop and phone: 8 passed.
- broker-portal*/broker-client* specs against my server: all pass
  except 3 tests in `broker-client.spec.ts` ("broker sends an invite
  after payment", "the bank has no client seat, page or link", "S1
  another client's invite link"), which fail identically on a clean
  checkout of origin/claude/broker-int (verified in a worktree): not
  caused by PF2.
- Final run after the last broker-int merge (DOC2, AI1 included):
  `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; vitest on
  module-boundary, crm-removal, crm-boundary, module-wiring-doc,
  kernel-registry, module-state, boundaries, arabic-audit/surfaces,
  style-rules, rtl-css, tenant-*, broker-*, crm-*, wiring-crm: 113
  files, 1552 tests pass; my spec 8 pass; broker shard (port 4482)
  237 passed, exit 0; golden shard (port 4481, no GOLDEN_WRITE) 2
  passed, exit 0. Earlier, after the PF1 merge: broker-portal and
  broker-client specs;
  broker-portal/broker-client specs: same 3 pre-existing failures (6
  with the phone runs), none in PF2 code.
- Screenshots: `docs/broker/look/pf2/` (d- = 1440x900, m- = 390x844),
  11 steps each, viewed.

## Open items for the controller

- EN1's Customer door and the customer dashboard "Get a new quote"
  should link to `#/get-quote/health` (works from inside the app).
- DOC2's document reader was not on broker-int; no Emirates ID upload
  was added.
- Client app says "pre-authorisation" (the portal word guard forbids
  "approv" in portal source).
- Expected commission for an online sale is not added to the
  commission module (its statement checks would show a new exception).

## What the presenter clicks

1. Open `#/get-quote/health` (the campaign link). Say: demo panel.
2. Type name, email, phone; add date of birth; "Add a spouse" and "Add a
   child"; leave salary mid; "See plans".
3. Read the cards; filter "With maternity"; tick three plans; "Why this
   price" on one; "Compare 3 plans side by side"; "Choose this plan".
4. Answer No to every question (or Yes to one to show the review path);
   "Review and pay"; "Pay AED ... (Demo)".
5. Done: policy issued, receipt, three SAMPLE cards; "Set up your app".
6. Invite page: any 8-character password, code 482913, "Sign in".
7. Client app: My cover (benefits table, cards, how to claim, network by
   emirate), Payments (paid), Documents, Messages.
8. Sign out, sign in as the principal broker: Leads (source Online
   quote), Bind and issue (issued, paid), Clients (the family), Premium
   book, Home.
9. For the review path: Activities shows "Send the declaration to the
   insurer".
