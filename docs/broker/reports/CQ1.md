STATUS: DONE

# CQ1: the client's quotation, broker edition

Branch `claude/broker-cq1`, from `claude/broker-int` (merged again
before the final checks; one conflict, `broker-portal/mount.tsx`,
imports only).

## What was built

When the handler shares a quotation (state `shared`) with a client, the
client app shows it and the client can accept it.

- **Client Home** (`#/client`): a card "Your quotation: 3 options, valid
  until <date>". After acceptance it reads "Your quotation: option B
  chosen" with "You chose option B on <date>. We are arranging your
  cover with the insurer." An expired one reads "Your quotation has
  expired".
- **New page** `#/client/quotes` and `#/client/quotes/<id>`: each option
  side by side (insurer, cover, excess, add-ons, premium, our fee when
  there is one, 5% VAT, total), the recommended one marked, one "Accept
  this option" button per option (44 px). Opened from the Home card; the
  client nav keeps its seven buttons (an existing spec asserts seven).
- **Accept**: records the time and channel "Client app" (`portal`), sets
  the quotation `accepted`, and fires the same desk step as the staff
  accept (`broker-desk-accept`), so the opportunity goes to binding and
  the quotation shows on `#/crm/issue` for the producer.
- Never "Your policy is ready". An expired quotation cannot be accepted
  (no button, and the step refuses). Only the client's own household's
  quotations; an unshared, draft, declined or another client's one is
  never in the page's records.

## Files

- `broker-portal/quotes.ts` (pure: `clientQuotes`, `acceptByClient`;
  the record types carry no commission, no staff, no internal note).
- `broker-portal/pages/PortalQuotes.tsx`, `PortalHome.tsx` (Home card),
  `mount.tsx` (`useQuotes`), `routes.ts`, `words.ts` and `words-ar.ts`
  (key for key, Arabic included).
- `broker-quotes/desk.ts`: the desk step, extracted from `Detail.tsx`
  and used by the staff accept and the client accept (one path).
- `broker-client/access.ts`: `CLIENT_OFF_NAV` (pages with no button),
  route map word `quotes`, a quotation id (`qt-nnn` or `bq-nnnn`) is
  accepted by shape; the page, not the book, says whose it is and shows
  "We cannot find that quotation in your account" for any other id.
  `ClientShell.tsx`, `ClientPages.tsx`: page by id.
- `crm/actions.ts`, `crm/state.ts`, `crm/access.ts`: see decision 1.
- Tests: `tests/unit/broker-client-quotes.test.ts` (scope: only own,
  accept path, expiry, route map), `tests/unit/crm-broker-client-accept.test.ts`
  (reaches Bind and issue; refused for another client or without the
  flag), helper `tests/helpers/bq-quotes.ts`. Browser:
  `e2e/broker-portal.spec.ts` "the handler shares, the client accepts,
  the producer binds" (desktop and phone): handler builds and shares
  with Faisal Barakat (cli-053), the client sees the Home card and the
  page, presses "Accept option B", sees the chosen line, Hide amounts
  masks money, then the producer finds the client on `#/crm/issue`.

## Decisions

1. **A client seat has no CRM access of its own.** A client signs in
   with base role "employee"; on the broker that made the CRM treat a
   client as a producer in the reducer (the UI never offered it).
   `seatOfState` now reads a client sign-in as read-only. The one step
   a client may take is `broker-desk-accept` / `-unaccept` carrying
   `viaClient` equal to their own id; it runs as the sales desk
   (`DESK_SEAT`), so its attachment and move to binding work. Any other
   id, a missing flag or any other CRM action is refused.
2. The Home card links to the quotation; the quotation is not a nav
   button (see above).
3. The client's price shows the broker's fee they are billed (their own
   line), never insurer fees or commission.
4. A staff-accepted quotation also shows on the client page as chosen
   ("Recorded at 09:00 through your handler").

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | 0 |
| `pnpm lines` (after `rm -rf apps/web/e2e-progress`) | 0 |
| Unit: broker-client, -clients, -portal (render, scope), -quotes, -links, -nav, module-state, arabic-audit, arabic-parity, leak-routes, leak-settle, seat-matrix, seat-urls, seat-switch-in-page, b7, b8, desk-ipleak, mask-leaks, new tests | 0 (22 files, 372 tests) |
| Unit: `crm-*`, home-broker, broker-premiums, broker-renewals | 1: one failure, see below (21 files pass, 313 tests) |
| broker-portal and broker-client specs (one tab, desktop and phone) | all pass except the bank-seat test, see below |
| Broker shard `E2E_COMPANY=broker ... broker` | 1: 138 passed, 1 skipped, 1 failed (`broker-fleets` "starts a renewal in one step", see below) |
| Golden shard, no GOLDEN_WRITE | 0 (2 passed); `git status` clean after |

## Not green, and why

- `crm-removal.test.ts` "are exactly the listed files": it lists
  `apps/web/e2e/broker-client.spec.ts` as an unlisted file that names
  the sales desk. That spec is byte-identical to `claude/broker-int`
  (it came in with the merge, not from this branch); the failure is on
  the integration line. I did not add an allow-list entry. My own new
  test files keep the desk folder out of non-owned files (the desk test
  is `crm-broker-client-accept`).
- `broker-fleets.spec.ts` "one fleet ... renewal in one step": a strict
  mode clash on `getByText(/multi-car discount at renewal/)` (18
  matches). It failed once on phone and once on desktop in two shard
  runs, and passes when the spec file runs alone (10 of 10). Not in a
  file this branch touched.
- `broker-client.spec.ts` "the bank has no client seat" fails only when
  run against a server started for the broker company (it needs the
  bank at `/`); it passes in the broker shard.

## Open

- The producer sees the accepted quotation on Bind and issue, but the
  quotation page for the producer still has no "place the cover" line
  of its own beyond the existing banner (AW1 item 3, other fixers).
- The client quotation page lists a quotation's benefit lines only when
  the quotation has them (medical); motor shows excess and add-ons.
