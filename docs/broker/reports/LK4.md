STATUS: DONE

# LK4: look fixes on Client 360, the clients list and quotations

Branch `claude/broker-lk4` from `origin/claude/broker-int` (merged
again twice; last merge clean). No sub-agents, no pull request, no
deploy. `apps/web/e2e/golden` untouched. The bank is not touched.

## What changed, before and after

New shared helpers, `apps/web/src/broker-links/text.ts`: `dayWords`
(date as "26 October 2026", through the app's own `formatDate`),
`whenWords` ("26 October 2026, 08:06"; the clock time as written in
the record), `countOf`, `staffName`, `plainTitle`. No new date
formatter was written.

1. **Client 360** (`broker-clients/Profile.tsx`, `MessageList.tsx`,
   `detail.ts`, `parts.tsx`, `words.ts`)
   - Producer / Account handler: "Producer, PR-01" and "Account
     handler, AH-01" now read as the person's name (the label already
     says the role). Both employee slots show the employee seat's
     person, as the sales desk lists them.
   - Dates: "Client since 2020-10-07" is "7 October 2020"; "Visa expires
     2027-06-27" is "27 June 2027"; timeline "2026-10-09 08:06" is
     "9 October 2026, 08:06"; consent "on 2020-10-09 17:03 by in
     person" is "on 9 October 2020, 17:03, in person" (other channels:
     "by phone call", "by WhatsApp", "on the web form"). Also invoice
     due dates, policy ends, vehicle registration, quotation valid
     until, claim filed on, and the dates on the record pages
     (policy, claim, vehicle, quotation, document).
   - Files: "eid-cli-053.sample.pdf" and "schedule-pol-076.sample.pdf"
     are gone from the page. A document row reads "Emirates ID
     (sample)" / "Policy schedule POL-... (sample)", with "Sample
     document, added <date>" under it and "Expires <date>" at the end.
   - "1 invoice(s)": "1 invoice is overdue." / "2 invoices are
     overdue."
   - "Why this figure": the loose copy under the four figures is gone.
     Each figure now carries its own one-line reason under it ("Policies
     whose status is live today.", ...). The one in the red overdue
     banner stays: it sits right under the amount it explains.
2. **Clients list** (`ClientList.tsx`, `clients.module.css`): "Next end"
   reads "11 December 2026". A client with no cover reads one quiet
   "No cover with us yet" in the Cover column; the empty Next end and
   Overdue cells are a quiet dash (read aloud as "None").
3. **Quotations** (`broker-quotes/List.tsx`, `Detail.tsx`, `words.ts`,
   `bq.module.css`)
   - List: the row title is the client, the quotation number and
     version sit under it ("Daniel Malik", "qt-002, version 1"); the
     number is the builder's own (`bq-0001` for new ones, `qt-0NN` for
     the data set). "Valid until" reads "3 November 2026".
   - Default filter: "Open quotations" (drafts, waiting for the client
     and accepted; not expired or declined): 13 of 22 on this data,
     where it was 2 of 22. The page says so ("Showing open quotations
     (drafts, waiting and accepted): 13 of 22. Choose "All
     quotations" to see every one.") and the chip is pressed. Chips:
     Open quotations, Waiting for the client, Drafts (only when there
     are some), Accepted, All quotations. Waiting ones are listed first,
     then drafts, then accepted, newest first within each.
   - Detail: Valid until, Issued on, Shared and Client's choice read as
     words ("3 September 2026, by WhatsApp"); "opp-024" is replaced by
     a link reading "Dalia Mansoor, medical, quote comparison" (J2's
     `RecordLink` kept); the two buttons "Download PDF" and "Download"
     are now one: "Download quotation (PDF)"; the Client row is aligned
     with the other label and value rows.
4. **Demo-script item 7** (`broker-quotes/opp.ts`, `Detail.tsx`,
   `broker-links/model.ts`): after a new prospect's quotation (bq-0001)
   is accepted, the Opportunity row reads "<Prospect>: Motor, bind and
   issue" and links to that opportunity on the sales desk; the banner
   "This opportunity (...) is now at binding. Next: the producer
   places the cover..." shows for it too. Before acceptance it still
   reads "None linked" (there is no opportunity yet).
   The id comes from the Q1 `broker-desk-accept` step (`bq-opp-<number>`),
   through `deskOppId`; undoing the acceptance takes the line away.

## Tests added

- `tests/unit/broker-lk4-text.test.ts`: `dayWords`, `whenWords`,
  `countOf`, `staffName`, `plainTitle`.
- `tests/unit/broker-links.test.ts` (new `describe`): `oppLine` for a
  data-set opportunity, for a prospect before and after acceptance
  (through the real reducer), after undo; `deskOppId`/`deskOppHref`;
  the slot-to-person map equals the sales desk's.
- (The mention of the sales desk is kept in `broker-links/model.ts`, a
  file already listed in the crm-removal manifest, so no manifest
  entry was added.)

## Two existing browser specs changed (a selector each; read this)

Both asserted the exact text this task was asked to remove. Neither
assertion was weakened, skipped or deleted; each still clicks the same
link and checks the same URL.
- `e2e/broker-clients.spec.ts` "a policy row opens its own page": the
  link was found by `/Ends 20/` (an ISO year); now `/Ends \d/`.
- `e2e/broker-links.spec.ts` "client to quotation, then back": the
  opportunity link was found by the name `opp-024`; now by
  `/Dalia Mansoor, medical, quote comparison/`.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0 (after the last merge).
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0.
- Unit, after the last merge: module-state, arabic-audit,
  arabic-surfaces, style-rules, rtl-css, crm-removal,
  broker-p1-consistency, boundaries, broker-clients, broker-quotes
  (all three), broker-links, broker-lk4-text, crm-broker-accept/issue/
  seed: 18 files, 211 tests, exit 0. Earlier on the pre-merge tree the
  wider touched-folder batches (20 files, 295 tests; 9 files, 135
  tests, motor claims and claim desk) also passed, exit 0.
- Browser specs against my server (E2E_COMPANY=broker, port 4514):
  broker-clients, broker-quotes, broker-links, broker-qx1,
  broker-motorclaims-mc1 all pass at desktop and phone. In
  broker-client.spec.ts, "the broker sends an invite after payment"
  and "S1: a signed-in client cannot use another client's invite
  link" fail the same way on an untouched `origin/claude/broker-int`
  build (the invite button for cli-016 is disabled), so they are not
  from this work; they are not in the broker shard. "the bank has no
  client seat" in broker-client.spec.ts and "the bank never shows the
  page or the broker stages" in crm-broker-issue.spec.ts assert the
  bank company, so they cannot pass on a broker-built server (same
  as QX1's note); the golden shard covers the bank.
- Broker shard (`E2E_COMPANY=broker node scripts/e2e-shard.mjs
  broker`, my server stopped first): exit 0, 153 passed, 1 skipped
  (skip is the shard's own).
- Golden shard (`node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE):
  exit 0, 2 passed. The bank is unchanged.

## Look

Screenshots at 1440x900 and 390x844 (deviceScaleFactor 1), each read by
eye, first screens committed in `docs/broker/look/lk4/`
(client360, clients, quotes, quote-detail, each -1440 and -390). No
sideways scroll; controls are the existing kit's 44 px ones.

## Left open

- The producer filter on the clients list still shows raw slots
  (PR-01 ...). Not in this task. Because the producers share two
  people between three slots, naming them there would show repeats.
- Household still lists Salma, Dalia and Yasmin twice (children and
  beneficiaries), as in the V6 report; not in this task.
- The 60 clients without cover show a dash in two columns beside the
  one sentence; a row with no cover and no overdue reads
  "No cover with us yet" and two dashes.

