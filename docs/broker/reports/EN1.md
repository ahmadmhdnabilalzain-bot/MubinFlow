STATUS: DONE

# EN1: the broker start screen (customer, company, brokerage)

Branch `claude/broker-en1`, from `claude/broker-int`, merged with it
again after CO1 and PF1 landed (last merge: broker-int 88c4a4710). No sub-agents,
no pull request, no deploy.

## What I built

Owner's words (19:30): open the app and choose customer, company or
the brokerage; each opens its own dashboard, all on the same data.

1. **Start screen** (`apps/web/src/start/`). Plain address of the broker
   company (`sahra`), nobody signed in, no page in the address: it
   shows "Sahra Demo Insurance Brokers" with three doors, each with an
   icon from the kit's set and one line: "I am a customer", "I am a
   company", "I work at the brokerage", and the line "Demo: all three
   see the same live data."
   - `start.ts`: the pure rules (`startScreenShows`, the people, what
     each card signs in as). `StartScreen.tsx` + `start.module.css`:
     the screen (kit Card and IconChip, tokens only, 44 px targets,
     hover only inside `@media (hover: hover)`). `words.ts`: the words
     (English; Arabic is parked, same fallback as broker-client).
   - `App.tsx`: one branch before the sign-in page. Shows only when
     `isBrokerCompany()` and not signed in and the hash is empty, `#/`
     or `#/home`. A deep link (`#/broker/...`, `#/client/...`,
     `#/get-quote/...`) and a stored `signedIn` open their page directly,
     as before. The bank (`?tenant=zarqan`, and the suite's default
     build) never shows it: its start and sign-in are untouched.
2. **Customer door**: cards for Faisal Barakat (cli-053), Nadia Aziz
   (cli-099), Mazen Farouk (cli-016): signs in as that client through
   the sign-in gate (`useSignInGate`, the same path as the sign-in
   page) and opens the client app Home. "New visitor, no policy yet"
   has two links, "Get a motor quote" (`#/get-quote/motor`, live from
   PF1) and "Get a health quote" (`#/get-quote/health`: shows "Coming
   next" until PF2's page exists, then turns into the link by itself).
   The client Home (`broker-portal/pages/PortalHome.tsx`) now has a
   **Quick actions** block (`QuickActions.tsx`, words in
   `quickWords.ts`): start a claim, pay, get a new quote, find a
   hospital or garage, documents, ask the assistant. Quote falls back to
   the quotations page and the assistant reads "Coming next" until AI1's
   page exists; both switch to the real link on their own. Policies,
   renewals, amounts due and open claims were already on that Home.
3. **Company door**: the showcase company's contacts from CO1
   (`COMPANY_CONTACTS`): Noura Al Ketbi (HR and Administration Manager)
   and Rashid Karim (Fleet and Operations Manager) of Harbour Demo
   Logistics LLC, and Mariam Al Falasi of Dunes Demo Facilities. Signs in
   as `client:cli-001~ctc-001-hr` etc. (company seat plus contact). The
   company Overview (`broker-company/pages/Overview.tsx`) now has
   **Quick actions** (`Quick.tsx`, `quickWords.ts`): add a joiner
   (`#/client/members`), add a vehicle (`#/client/fleet`), pay, quote a
   new fleet (`#/get-quote/fleet`), quote group medical
   (`#/get-quote/group-medical`). Policies, invoices due, open requests
   were already on the Overview.
4. **Brokerage door**: six cards, one line each about what that person
   sees: Principal broker (Yousef Al Hammadi), Sales team manager
   (Vikram Menon), Account handler (Jerome Castillo), Finance officer
   (George Haddad), Accountant (Khalfan Al Ghfeli), HR (Maryam Al
   Qassimi). Each signs in as before and opens the staff Home. **"More
   sign-in options"** shows the existing sign-in page unchanged (every
   "Sign in as ..." button), with a "Back to the start" button
   (`SignIn` got an optional `onBack`; the bank never passes it).
5. **Switch view**: a button in the client app header (customers and
   company contacts) and a menu item in the staff account menu
   (`RoleMenu`, broker company only). It signs out and clears the page
   from the address (`start/switchView.ts`), so the start screen shows.
   "Sign out" stays beside it.

No new state keys or reducers (the door is local screen state), so no
`kernel.expect.ts` change. Nothing outside `src/crm` names the crm
module, so `crm-removal`'s manifest needed no entry. No `Date.now`.

## Existing specs I had to touch (same checks, one extra step)

The start screen now sits in front of the sign-in page for the broker's
plain address, so a spec that opened it signed out and looked for a
"Sign in as ..." button first needs to pass through the brokerage door.
New shared helper `e2e/broker-start-helpers.ts` (`pastStart`): waits for
the door or the target button, clicks the door and, if the person is not
on its cards, "More sign-in options"; does nothing when there is no start
screen. Added one call, no assertion removed or loosened, in:
`broker-client.spec.ts` (client signs in from the sign-in screen),
`broker-commission.spec.ts` and `broker-homes.spec.ts` (`signIn`, and
the seat-names test), `broker-co1.spec.ts` (contacts listed on the
sign-in page; staff sign-in after sign out). Nothing under
`e2e/golden/` was touched.

## Tests

- `tests/unit/start-screen.test.ts` (13 tests): which door shows when
  (empty hash, `#/`, `#/home`; never over a deep link, never when signed
  in, never for the bank), each person maps to the right seat and the
  broker offers it, each customer has cover, company contacts sign in as
  the company, the six staff seats map to the sign-in page's roles and
  grants, a journey link counts as ready only when its page exists.
- `e2e/broker-start.spec.ts` (9 tests, desktop and phone): open "/" with
  nobody signed in, three doors, no sideways scroll; each door opens its
  dashboard (Faisal, Noura, Yousef); the full sign-in page stays reachable
  and Back works; Switch view returns from the customer dashboard, the
  company dashboard and the staff menu; a deep link and a stored sign-in
  skip the screen; the bank never shows it; a new visitor reaches the
  online quote journey.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 ("line length ok (max 80)") |
| Unit: all `tests/unit/` broker-\*, crm-\*, module-state, module-boundary, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, crm-boundary, boundaries, kernel-registry, tenant-\*, start-\*, plus sign-in\*, home-broker\*, route-guard\*, shell-nav, seat-switch | 112 files, 1506 passed, 1 skipped, exit 0 |
| My browser spec + broker-client\*, broker-sector-gate\*, broker-homes, broker-company, broker-portal against my server (desktop and phone) | 183 passed; 8 failed, see below |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | 215 passed, 4 failed (all `broker-campaigns.spec.ts:46`, fixed on `broker-int` since, see below), exit 1. I ran it before the final merge and re-ran the specs it touches after it |
| `node scripts/e2e-shard.mjs core` (bank) | first run timed out at 20 min under load with 22 tests stuck at the 4 min test timeout (persona menu clicks); rerun alone: 215 passed, 13 skipped, exit 0 |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | First run: `hr` passed, `gm` failed by one line in the count (every line present both ways, 75417 vs 75416; the walk reads the page on a timer under load). Rerun of `gm` alone on my build: passed. Whole shard rerun: passed, exit 0. Not run with GOLDEN_WRITE; `e2e/golden/` untouched |

Failures that are not from this change:
- `broker-campaigns.spec.ts:46` ("create and send a campaign ...", 4
  runs in the broker shard): failed at `getByText('Sent here,
  simulated')`. It signs in by a stored `signedIn`, so the start screen is
  not in its path. It passed on a clean `broker-int` fetched later and
  passes on my branch after the final merge (88c4a4710, "two specs read
  today's words"), so it was a spec/wording gap on `broker-int`, not this
  change. After that merge: campaigns, start, co1, broker-client and
  sector-gate specs, desktop and phone: 114 passed, 2 failed (below).
- `broker-client.spec.ts:215` "the bank has no client seat" opens "/"
  expecting the bank, so it fails on a broker-pinned server by design; it
  runs in the core shard on the bank build, which passed.
- With my own server run (not the shard) the `broker-company.spec.ts:82`
  test fails only because I ran Playwright without `E2E_COMPANY=broker`
  (it checks which company the build opens); it passes inside the shard.
- Earlier broker-client invite tests (`:149`, `:207`, `:310`) failed on a
  clean `broker-int` before the merge that fixed them (2a0fadd08), and
  pass in the shard now.

## The presenter's click script

1. Open the plain address. You see "Sahra Demo Insurance Brokers" and
   three doors.
2. **I am a customer** -> **Faisal Barakat**. His dashboard: policies,
   what is owed, an open claim, Quick actions. Tap **Get a new quote**
   to show the online journey, or **Switch view** (top bar).
3. **I am a company** -> **Noura Al Ketbi** (HR and Administration
   Manager). The company dashboard: policies, invoices due, open
   requests, Quick actions (**Add a joiner**, **Add a vehicle**, **Pay**,
   **Quote a new fleet**, **Quote group medical**). **Switch view**.
4. **I work at the brokerage** -> **Principal broker (Yousef Al
   Hammadi)**: the broker Home. Open the account menu (top right) ->
   **Switch view**. Pick **Account handler (Jerome Castillo)** to show
   the same book from the handler's side.
5. Anything a customer or company does (a payment, a joiner request) is
   on the staff pages: same data, same app.
6. For a seat that is not on the cards: brokerage door -> **More sign-in
   options**. The bank: `?tenant=zarqan`, unchanged.

## Late change (controller, 20:31)
Brokerage door now has seven cards: a Salesperson seat (Aisha Al Muhairi)
joins Account handler (Jerome Castillo); the manager reads "Sees the whole
book and assigns leads", the two salespeople "Sees only their own leads
and clients". Descriptions only: the gating belongs to OB1; no second
permission system. Merged broker-int again; typecheck, lines, start unit
test (13) and start spec (9, desktop) pass. No new module (no inventory row).

## Screenshots

`docs/broker/look/en1/`: start, customer door, customer dashboard,
company door, company dashboard, brokerage door, broker dashboard, each
at 1440x900 (`-d`) and 390x844 (`-m`), deviceScaleFactor 1. No sideways
scroll in any of the 14 (measured). I looked at each.

## Left open

- Health quote link (`#/get-quote/health`) and the assistant: "Coming
  next" until PF2 and AI1 land; they become links without a code change.
- Arabic is parked, as in the rest of the broker edition: the Arabic
  reader gets the English line.
