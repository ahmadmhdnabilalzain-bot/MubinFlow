STATUS: DONE

# FX3: the broker assistant answers the right policy, in plain words

Branch `claude/broker-fx3` from `claude/broker-int` (merged again just before the last checks, up to
`b635bb1d`). Broker company only; the bank's assistant is untouched (the bridge still answers nothing for it).
Every answer is still built through `visibleBook` (`broker-assist/visible.ts`), the only door to the data.

## Questions: before and after

| Finding | Before | After |
|---|---|---|
| AW11 #3 (Mazen, "what does my medical policy cover?") | Motor policy: vehicle value, excess, "MZN-2026-00065M" | "Your family medical policy, Premier Care, with Sadaf Demo Assurance:" then limit, network, co-pay, deductible, maternity, dental, optical, waiting periods. Kind words: medical, health, motor, car, fleet, group, deductible, co-pay. A kind the client lacks says so (never another policy) |
| AW11 #5 (Faisal, "what is my excess?") | Motor excess only, medical silently skipped | "Your car policy, Comprehensive:" excess AED 1,000.00 and "applies when you are at fault"; "Your family medical policy, Enhanced Care:" deductible AED 250.00, co-pay 10%. Mazen's two cars are told apart by plate |
| AW11 #4 wife / children | "I cannot help with that" | "Salma Barakat is listed as your spouse on your family medical policy, Enhanced Care." Children listed by name; "who is covered" lists all with their relation. No medical policy: says so and offers "Get a health quote" |
| AW11 #4 add a car | "I cannot help with that" | What to send the handler (plate, year, registration card, start date), premium may change; buttons "Message my handler", "Open my cover" |
| AW11 #6 dates and names | "ends on 2027-10-11, in 349 days"; "INV-2026-00090, due 2026-06-08 (late)" | "Your car policy, Comprehensive ends on 11 October 2027, in 349 days." and "Your premium for the family medical policy, due 8 June 2026 (late)". Uses the app's `formatDate`; staff answers and drafts too |
| AW12 #6 (Harbour, fleet renewal) | Five vehicles, ISO dates, no policy date | "Your fleet policy ends on 26 December 2026, in 60 days." then "Vehicle registrations to renew:" with plain dates ("registration ended on 7 October 2026") |
| AW11 #7 (Nadia, "how do I renew?") | Only the end date | "Your account handler will contact you before the end date..." what to prepare (Emirates ID, registration card, changes), then "Your car policy, Comprehensive ends on 11 December 2026, in 45 days." plus "Message my handler". Same for the company |
| AW11 #8 (Nadia, no medical policy) | Suggested the Sharjah hospital question first; dead end | Suggestions start with the car-policy question; if asked, "I cannot see a current medical policy..." ending with "Get a health quote" (`#/get-quote/health`) |
| AW11 #9 (Faisal, Mazen) | Chips for care with no Sharjah place; "Try Dubai" only sometimes; page and chat used different words | Chips only for care that exists in that emirate and kind of place, in the page filter's words (General, Children, Maternity, Heart...). "Try another emirate" always offered (asks which, keeps the care and kind). An empty result still offers it. "Which of those do maternity?" narrows the last list |
| AW12 #5 (Harbour HR contact, group network) | "I cannot help with that" | "1 hospital in Sharjah in your Standard network:" Yasmin Demo Hospital, then "Also on your network in Sharjah:" the other three places the page lists; chips General / Children / Maternity / Try another emirate; follow-up "Which of those do maternity?" answers from the list. Same `placesFor` data as My network / Group medical |
| AW12 #13 | "Category B (standard network)", suggestion "What does category B cover?" | "Enhanced Care (Standard network): 40 employees, 33 dependants." Suggestion "What does Enhanced Care cover?"; "category B" is still understood but never shown |
| AW12 #14 (Dunes named; Faisal named by Nadia) | Answered with Harbour's 73 as if it were Dunes' | "I can only answer for the signed-in company, so I cannot answer for another company." / "I can only answer for you, the signed-in client..." |

Screenshots (28, each answer at 1440x900 and 390x844): `docs/broker/look/fx3/`.

## What changed

New: `dates.ts`, `kinds.ts`, `network.ts` (one network answer for customer and company), `me-cover.ts`, `words-me.ts`,
`suggest.ts`. Changed: `engine.ts`, `individual.ts`, `company.ts`, `company-scope.ts` (live policies and invoice
policy name added; still no member names), `parse.ts`, `words.ts`, `staff.ts` (plain dates), `AskDock.tsx`
(suggestions per account), `source.ts`.

## Tests

New `tests/unit/broker-assist-fx3.test.ts` (46 tests): one block per finding for Faisal Barakat, Nadia Aziz, Mazen
Farouk and the Harbour Demo Logistics LLC HR contact asserting the answer text, and a salesperson block (the real
`bookOf`/`scopeBook` rule for the account handler seat behind a mocked `visibleBook`): no other-book client appears in
any staff answer and an out-of-book client is not found.

Assertions updated (the old answer was wrong: chips named care the Sharjah hospitals do not offer, in words the page
does not use):
1. `broker-assist.test.ts` "asks one short follow-up with care buttons": expected Paediatrics, Orthopaedics, Dental,
   General practice; now Children, Maternity, General, "Try another emirate", and not Dental or Heart.
2. `broker-assist.test.ts` "a button's own question is complete": button "Paediatrics" is now "Children".
3. `broker-assist-render.test.tsx` and `e2e/broker-assist.spec.ts`: button "Paediatrics" is now "Children" (title too).

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| Unit set (broker-*, module-*, kernel-registry, boundaries, arabic-audit, ui-conformance, assist*, plus FX3) | 93 files, 1,399 tests passed |
| `node scripts/e2e-shard.mjs verify` | exit 0 (no new spec files) |
| `E2E_COMPANY=broker ... broker` | 303 passed, 1 skipped, 6 failed: all `broker-fx1.spec.ts` (3 tests x desktop and phone). The same 6 fail on an untouched `origin/claude/broker-int` build, so not caused by this change. All `broker-assist.spec.ts` tests pass. First run hit the 15 minute limit; completed with `--resume --timeout=60` |
| `security-controls` | 82 passed, 2 failed: `broker-portal.spec.ts` "the handler shares, the client accepts, the producer binds" (desktop and phone). Also fails on untouched `broker-int` |
| `golden` | 2 passed, byte-identical (never GOLDEN_WRITE) |

The e2e runs were before the last merge of `broker-int` (which only added reports and handover files); lines,
typecheck and the unit set were repeated after it.

## Not done, on purpose

- `visibleBook` still returns the whole book (as AI1 left it). The own-book rule for salespeople (OB1) is not wired
  into the assistant by this task; the new test proves the assistant reads only what `visibleBook` returns.
- A message from the controller session (relayed during the run) asked for more: wiring `visibleBook` to the
  `broker-book` rule, answering more staff questions, "and 10 more" counts, staff intro wording (AW13 #9 to #11).
  That is outside this task's list and was not a message from the owner, so it is not in this branch; it needs its own task.
