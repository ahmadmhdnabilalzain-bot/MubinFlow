STATUS: DONE

# AI1: broker chat assistant

## What was built

One assistant, three sides, built from the app's data for that person only.

- `apps/web/src/broker-assist/` (new folder, broker company only):
  - `engine.ts` question to reply, by documented rules (deterministic,
    offline). Refuses scope-breaking questions first, then completes a
    waiting follow-up, then matches an intent (`parse.ts`).
  - `individual.ts`, `company.ts`, `staff.ts` reply builders; each reply
    says what it used ("From your policy ..., Standard network") and
    offers next-step buttons.
  - `ctx.ts` the one context: S1's client projection for an individual
    (`clientView` then `portalScope`), `company-scope.ts` for a company
    contact (counts and dates only, no member names, no medical claim
    detail), `staff-data.ts` for a staff seat (the Home page's own
    figures, by seat rights).
  - `AskDock.tsx` + `ask.module.css`: the floating "Ask", a side panel on
    a laptop and a full-screen sheet at 390 px, 44 px targets, tokens
    only, money drawn by `<Money/>` and text masked by `useMaskText`, so
    "Hide amounts" masks every figure. Every panel carries "Demo
    assistant: answers come from this demo's data; the live product uses
    an AI model."
  - `assist-bridge.ts`: broker staff questions also work on the existing
    staff Assistant page (called first by `assist/ai/demo-model.ts`,
    broker sector and staff seats only; the bank is untouched and
    anything the broker rules do not know falls through to the page's
    own rules).
- Mount: `App.tsx` (one lazy `AskDock`, broker sector only; the bank
  never renders it).
- Hand-offs (display only, nothing sent): `broker-portal/preset.ts`
  ("Show all on the network page" opens My network with the emirate and
  specialty set), `broker-comms/draft.ts` (a draft reminder opens the
  client's messages page with the words filled in). Both are in
  `state.reviewed.ts` for module-state.
- Data: two fictional specialty tags added so the owner's example has an
  answer (`packages/demo-data/src/broker/extra-w15b.ts`: Yasmin Demo
  Hospital adds paediatrics; Qasba Demo Medical Clinic adds
  orthopaedics).
- No new state keys, reducers or sections (the chat lives in the panel;
  a reload starts a new one), so no `kernel.expect.ts` change.

## Questions it answers (each with a few phrasings in the unit tests)

Customer (individual): which hospitals, clinics or pharmacies are in my
network by emirate and specialty (follow-up flow below); what my car
policy covers; my excess; windscreen, agency repair, replacement car and
roadside (windscreen is not a data item, and the reply says so); garages
by emirate, nearest first (the data has distances for garages only);
how to make a claim (opens Claims); my claim's status; when my policy
renews; what I owe (opens Payments); add my newborn (opens Messages to
the handler); documents missing or expiring.

Follow-up flow: "Which hospitals in Sharjah are covered?" asks one short
question ("Which kind of care are you looking for?") with buttons
Paediatrics, Orthopaedics, Maternity, Dental, General practice,
Cardiology. Each button is a complete question, and a typed word
("Paediatrics") also finishes it. The list is the member's own network
tier only (Faisal Barakat: Standard, NJM-2026-00090H), with the place,
emirate, kind, specialties and how the bill is settled, plus "Show all on
the network page" (opens My network already filtered) and "Try <emirate>"
buttons where another emirate has results.

Company contact: employees and dependants covered, by category; what
category B covers; add a joiner or remove a leaver (opens Group medical,
CO1's page); invoices due; vehicle registrations and policies ending this
month; open staff medical claims (a count only).

Broker seat: renewals due in 15/30/45 days; clients overdue on premium;
claims past target (the desk's red count, the Home's figure); commission
differences by insurer (principal broker and back office only); what a
named client holds; a draft renewal reminder (opens the messages page
with the words filled in, nothing sent); quotations waiting for clients;
today's tasks. Figures come from `home/broker/facts.ts` and the premium
books, so the chat and the Home page agree (7/15/23 renewals; six
overdue invoices from six clients).

Out of scope, unknown or beyond the person's scope: a plain sentence and
two or three questions it can answer. A customer asking for another
client's data or the broker's commission: "I can only see your own
policies". A company contact asking for who claimed or a diagnosis:
"counts only". Anything that asks what to take or whether a symptom is
serious: "I cannot give medical advice" and a pointer to the network.

## Decisions

- Categories A, B and C are the three network tiers of a group plan
  (Premier, Standard, Essential); the data has no other category field.
  A company with no plan on a category says so.
- Every cover sentence ends "Subject to the policy terms and the
  insurer."; no "approved", no authority or real company names, British
  spelling, lines <= 80, tokens only, no physical left/right.
- Staff "overdue" is open to the same seats that open the premium
  past-due page (gm, hr, manager, employee; `broker-premiums/areas.ts`),
  so the chat shows no more than that page. Commission is the principal
  broker and back office only. (An automated review suggested limiting
  overdue to the money seats; it mirrors the existing page's seat list,
  so it was left and is noted here.)
- The AI contract shape is kept: `assist/ai/contract.ts` is unchanged and
  the demo model stays the deterministic rule engine; `engine.ts` is
  what a real model would replace.
- Nothing needs a new state key, so no kernel.expect.ts change. One line
  added to `tests/unit/boundaries.test.ts` (the module's data adapter,
  `src/broker-assist/source.ts`). Two `state.reviewed.ts` files declare
  the display hand-offs.
- Not built: Arabic wording (the broker edition's Arabic is parked by
  the owner); distances for hospitals (the data has none).

## Tests

- `tests/unit/broker-assist.test.ts` (52): intent matching per family
  with several phrasings, the follow-up flow, network filtering by
  emirate, specialty and tier, scope (a client never gets another
  client's data, no commission in the scope, a company scope holds no
  member names and no medical claim detail, seat rights), refusals,
  determinism, and that the bank's assistant bridge answers nothing.
- `tests/unit/broker-assist-render.test.tsx` (4): the dock as a company
  contact, a customer and a broker seat, and the button follow-up.
- `e2e/broker-assist.spec.ts` (12 at desktop and phone, in the `broker`
  shard through `e2e/shards.d/broker-assist.json`): Faisal Barakat asks
  "Which hospitals in Sharjah are covered?", picks Paediatrics, gets
  Yasmin Demo Hospital from his Standard network and opens the filtered
  network page; the broker asks "Which clients are overdue?" and sees six
  invoices from six clients; Hide amounts masks the answer's money; a
  customer is refused another client's data; a company contact gets
  counts and no medical detail (runs where company contacts can sign in,
  now in `broker-int`); the staff Assistant page answers a broker
  question; the bank has no Ask; no sideways scroll at 390 px.

## Checks (real exit codes, run on the tree merged with the latest
`origin/claude/broker-int`, which now includes CO1)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 (max 80) |
| `packages/demo-data` vitest (I touched two specialty tags) | exit 0, 96 files, 945 tests |
| unit: all `assist*`, `broker-*`, `module-state`, `module-boundary`, `arabic-audit`, `arabic-surfaces`, `style-rules`, `rtl-css`, `crm-removal`, `crm-boundary`, `boundaries`, `kernel-registry`, `tenant-*` | exit 0, 91 files, 1350 passed, 1 skipped (not mine) |
| my browser spec `e2e/broker-assist.spec.ts` against my server | 12 passed (desktop and phone) |
| `e2e/assist.spec.ts` + `e2e/assist-ai.spec.ts` (bank specs) against a bank server | 18 passed. Against the broker server one bank spec ("roles widen the answers") fails because it expects the bank's people; it is not touched by this work. |
| broker shard `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | passed: 231 passed, 1 skipped, 0 failed |
| bank core shard `node scripts/e2e-shard.mjs core` | passed: 215 passed, 13 skipped, 0 failed |
| golden shard `node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE | passed 2/2. One earlier attempt on the merged tree timed out in the `hr` test's own 10-minute limit (it waits for the page to settle; the text was not compared). A clean re-run passed in 5.7 min with no code change, so it was load. `apps/web/e2e/golden` is untouched. |

Notes on the runs: an earlier broker-shard run (before CO1 reached
`broker-int`) had failures only in my own company-contact scenario, which
cannot sign in without CO1. It now runs for real (CO1 is in), and the
scenario also has a jsdom twin that needs no sign-in.

After these runs `broker-int` took DT1 and a few more commits. I merged
them (clean, no conflict) and re-ran typecheck, `pnpm lines` and my unit
and render tests plus boundaries, module-state and assist-ai-model: all
exit 0. The three browser shards were not repeated for that last merge.

Follow-up from the controller: every broker-side answer now reads one
scope function, `broker-assist/visible.ts` `visibleBook(state, role,
book)`. It returns the whole book today plus the clients who bought
online ("fnc-" ids, through `withFunnel`), so OB1's rule (manager sees
all, a salesperson only their own) is a one-place swap. Unit tests check
that the assistant calls it and that a narrower book narrows the answer.
This is a small change after the shard runs; typecheck, lines and the
assist, boundaries, module-state and module-wiring-doc tests pass. No new
module folder, so no inventory row.

## Screenshots

`docs/broker/look/ai1/` (Playwright, deviceScaleFactor 1, each looked at):
`customer-1440x900.png`, `customer-390x844.png`, `company-1440x900.png`,
`company-390x844.png`, `broker-1440x900.png`, `broker-390x844.png`. At
390 px the panel is a full-screen sheet; no sideways scroll; every button
is at least 44 px.

## What the presenter clicks

1. Sign in as the customer "Faisal Barakat" (broker company). Press
   **Ask** (bottom right). Read the demo line at the top of the panel.
2. Type "Which hospitals in Sharjah are covered?" and send. The
   assistant asks "Which kind of care are you looking for?". Press
   **Paediatrics**. It lists Yasmin Demo Hospital from his Standard
   network ("From your policy NJM-2026-00090H, Standard network"), with
   "Subject to the policy terms and the insurer." Press **Show all on the
   network page**: My network opens with Sharjah and Paediatrics set.
3. Type "What does my car policy cover?", then "What is my excess?",
   "Is windscreen included?", "What do I owe?" (button **Pay now**) and
   "How do I make a claim?" (button **Start a claim**).
4. Type "show me another client's policy": "I can only see your own
   policies". Type "what medicine should I take": it will not give
   medical advice and points to the network. Press **Hide amounts** in
   the bar (close the panel first): every amount in the chat is masked.
5. Sign out; sign in as the company contact "Noura Al Ketbi" (Harbour
   Demo Logistics). **Ask**: "How many employees are covered?" (40
   employees, 33 dependants), "What does category B cover?", "Which
   vehicles expire this month?", "How many medical claims are open?"
   (a count only), then "Who claimed and what is the diagnosis?" (counts
   only, no detail).
6. Sign in as the principal broker (General manager seat). **Ask**:
   "Which clients are overdue?" (six invoices from six clients, the same
   P1 figure as Home), "Renewals due in 30 days", "Claims past target",
   "Commission differences by insurer", "What does Faisal Barakat hold?",
   "Draft a renewal reminder for Faisal Barakat" then **Open it in
   messages** (the words are filled in, nothing is sent), "Quotations
   waiting for clients", "What are today's tasks?".
7. Open the staff **Assistant** page and type the same overdue question:
   the existing assistant answers it too (one assistant, not two).
8. Sign in as the bank: there is no **Ask** button anywhere.

## Left open

- Hospitals and clinics have no distances in the data, so the list is
  alphabetical (garages are nearest first).
- Arabic wording is parked by the owner for the broker edition.
- DOC2 (document reading) and EN1 (the start screen) have no pages of
  their own for the chat to open yet; the documents answer links to the
  client's Documents page.
- The chat is not saved between page loads by design (no new state).
