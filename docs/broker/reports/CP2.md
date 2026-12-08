STATUS: DONE

# CP2: words audit of the broker edition before the demo

Branch `claude/broker-cp2`, from `claude/broker-int` at 82954173c (no newer
commit on `claude/broker-int` when this was written, so the merge was
already up to date).

## How the pages were read

A Playwright crawler (throwaway scripts, not committed) opened the built
app at `/?tenant=sahra` and signed in through the start screen's own
buttons, as each seat:

| Seat | Door and person | Pages visited |
|---|---|---|
| Principal broker | brokerage, Yousef Al Hammadi | 111 |
| Sales team manager | brokerage, Vikram Menon | 98 |
| Salesperson | brokerage, Aisha Al Muhairi | 94 |
| Account handler | brokerage, Jerome Castillo | 95 |
| Finance officer | brokerage, George Haddad | 101 |
| Accountant | brokerage, Khalfan Al Ghfeli | 101 |
| HR | brokerage, Maryam Al Qassimi | 52 |
| Customers | Faisal Barakat, Mazen Farouk | 14 each |
| Company contacts | Noura Al Ketbi, Mariam Al Falasi | 11 each |
| Public | `#/get-quote/motor`, `/health`, `/fleet`, `/group-medical`, plus a full walk of the motor and health journeys to "Your policy is issued" and the app set-up | 4 journeys |

On every page it also clicked up to 22 buttons, tabs, menus and dialog
openers (language switch, Ask / search, notifications, "Why this figure",
Send, Issue, Mark done and the like), read the text after each click
(dialogs, menus, toasts, empty states) and followed every in-app link
(two pages per route shape). About 51,000 text lines were collected and
matched against the eight rules; Arabic lines were skipped. Separately,
every page the principal broker reached (124) was checked for an action
word (send, upload, scan, reader, message, link) with no "Demo",
"simulated", "sample" or "fictional" in the page: none was found (the one
hit, `#/crm/templates`, is a settings page that simulates nothing).

What the crawl found for each rule, in one line:

1. American spelling: none in the visible text. ("licence" is correct
   British for the noun and is used everywhere; "cancelled" is used
   everywhere.)
2. "approve", "approval", "approved": none on any page, for any seat.
3. Real names: none. Every insurer, administrator, hospital, clinic,
   pharmacy, garage and company shown carries "Demo". No bank, regulator,
   payment provider or competitor is named. One brand is named: WhatsApp
   (see the table).
4. Simulated things: every page that sends, uploads, scans or pays says
   so ("Demo: ..." or "(simulated)"). No unlabelled one found.
5. Promises: none of "guaranteed", "fully compliant", "approved by",
   "certified", "instant approval". One soft label, "Lowest price" (see
   the table).
6. One word per thing: see the table.
7. Plurals, case, raw ids, ISO dates: 15 fixed, the rest listed.

## Every finding

Fixed means the words were changed in a broker module and nothing else.
No logic, number or test intent was touched.

| # | Page (seat) | Text seen | Rule | Result | Why |
|---|---|---|---|---|---|
| 1 | Claim page, `#/broker-claimdesk/claim/<id>`, Send to the insurer (principal broker, handler) | "Date of incident: 2026-10-09" in the notification to the insurer | 7 ISO date | Fixed: "9 October 2026" | `broker-claimdesk/dispatch.ts` now uses `dayWords` |
| 2 | New client onboarding, `#/broker-docs/onboarding/<client>`, Log | "2026-10-27, Intake questionnaire sent, call, receipt BD-CAL-0001" | 7 ISO date | Fixed: "27 October 2026, ..." | `broker-docs/OnboardingDetail.tsx` |
| 3 | Insurer statement, exception drafts to the insurer (principal broker) | "Hello, your 2026-10 statement lists policy ..." | 7 ISO date | Fixed: "your October 2026 statement" | `monthWords` in `broker-commission/model.ts` (all five drafts) |
| 4 | Insurer statement, About tab (principal broker, finance, accountant) | "Statement: stm-najma-2026-10" | 7 raw id | Fixed: "Najma Demo Insurance, October 2026" | `broker-commission/StatementPage.tsx` |
| 5 | Campaigns, new campaign and the renewal message (principal broker, manager) | "... See your options here: #/get-quote/qte_.... your account handler can help." (lower case after a full stop) | 7 case | Fixed: "For help, ask your account handler." | `broker-campaigns/words.ts` and `seeded.ts` |
| 6 | Health journey, plan card, Network (public) | "Premier Demo Network: 5 hospitals, 1 clinics, 5 pharmacies" | 7 plural | Fixed: "1 clinic" | `broker-funnel/health/facts.tsx`, template now `{h}, {c}, {p}` |
| 7 | Group medical request, staff census summary (public) | "female: 4, male: 4" | 7 case | Fixed: "Female: 4, Male: 4" | `broker-funnel/corporate/GroupMedicalRequest.tsx` |
| 8 | Client app, Profile (customer) | "head · Abu Dhabi · +971 ...", "spouse ·", "child ·" | 7 raw value | Fixed: "Main member", "Spouse", "Child", "Parent" | `broker-client/ClientPages.tsx`, `words.ts` |
| 9 | Client app, My cover, What you pay (customer) | "... roadside help, replacement car, personal accident (driver and passengers), gcc cover, off-road cover." | 1/7 case | Fixed: "GCC cover" | `broker-portal/cover.ts` |
| 10 | Vehicle page, `#/broker/clients/<client>/vehicle/<id>` (all staff) | Class "suv", "van", "saloon"; Use "private", "business" | 7 case | Fixed: "SUV", "Van", "Saloon", "Private", "Business" | `broker-clients/detail.ts` |
| 11 | Documents expiring, Handler column and the "Task made for ..." toast (principal broker, handler) | "AH-01", "AH-02", "Task made for AH-02: ..." | 7 raw id | Fixed: "Account handler 1, Jerome Castillo" | `broker-expiry/View.tsx` uses `slotWord` |
| 12 | Performance, bar chart labels (principal broker) | "PR-01", "PR-02", "PR-03" | 7 raw id | Fixed: the person's name | `broker-paycom/Performance.tsx` |
| 13 | Client app, Messages, a shared quotation (company contact) | "Quotation qt-018 v1: three options, valid to 2026-11-10." | 7 ISO date | Fixed: "valid to 10 November 2026" | `broker-portal/pages/PortalMessages.tsx` uses `plainText` |
| 14 | Motor claim, garage panel (handler) | Slot buttons "2026-10-28 09:00" and the chip, toast and simulated messages "Slot 2026-10-28 09:00" | 7 ISO date | Fixed: "28 October 2026 09:00" | `broker-motorclaims/GaragePanel.tsx`, `flow.ts` |
| 15 | Start screen, first door (everyone) | "I am a customer" while every page says "client" | 6 one word | Fixed: "I am a client" | `start/words.ts`; `e2e/broker-start.spec.ts` assertions updated (listed below) |
| 16 | App set-up after buying online (public) | "Step 2 of 2: second step" | 7 stray wording | Fixed: "Step 2 of 2: enter the code" | `broker-client/words.ts` |

### Left for the owner or the controller (not plain wording, or not broker words)

| # | Page (seat) | Text seen | Rule | Why left | Suggestion |
|---|---|---|---|---|---|
| L1 | Ask, search or run a command (Ctrl or Cmd + K), every staff seat | The palette lists the bank's pages and actions: "Background checks", "Corporate tax workings", "WPS route", "Enter bank details", "Go to payslip", "Pay trade-off", "My career lattice", "Payslip: <name>" for every person, "Demo: switch to Maryam Al Qassimi, HR manager" and so on | wrong edition's words | Shell code, shared with the bank; the brief says never touch the bank's wording | Highest risk on the list. If the palette is opened in the demo it shows payroll. Hide it, or filter it to the broker's pages, before the demo |
| L2 | Left rail, principal broker and HR | "People 33", "Pay 7", "Reports 10" groups carry the bank's pages | wrong edition's words | Same: shell | As L1 |
| L3 | Home, HR seat (Maryam Al Qassimi) | The bank's HR home: "Net pay to 31 people", "October pay run", "Pay day mode", "Fix 2", and short dates "30 Oct", "27 Oct" that no broker page uses | wrong edition's words, 7 date style | `src/home` HR page is the bank's | Do not sign in as HR in the demo, or give HR a broker home |
| L4 | Pages a seat may not open, e.g. `#/crm/templates` as the manager | "This page is for the principal broker. ... ask for access: your line manager, HR and IT each sign the request." | bank words | Shell message | Fine for a demo unless that page is opened by mistake |
| L5 | Quotation list, page titles, Client 360, Issued toast, client Messages, file names (everyone) | Quotation numbers read three ways: "qt-018, version 1" and "Quotation qt-018" (lower case, looks like an internal id), "Issued bq-0002, version 1." and "Q-018" / "Quotation Q-001" in the sales desk, "Quotation qt-018.pdf" | 6 number formats, 7 raw id | About 25 places read the id as the number, and `e2e/broker-links.spec.ts` asserts `qt-001`. A fix needs one `quoteNo()` helper and updates to that spec | Show "QT-018" everywhere and use the same number on the sales desk. Policy, invoice and claim numbers (WHT-2025-00012H, INV-2026-00001, CLM-2026-0004) are already in upper case |
| L6 | Campaign page, People list (principal broker, manager) | Each person's link shows as "#/get-quote/qte_ab3c8fc3..." (a 36-character token) | 7 raw id | It is the real link people copy; changing it is a layout change | Show "Personal link" with a Copy button |
| L7 | Many client pages and messages | "Your handler", "the handler" and "your account handler" for the same person; staff rows read "Account handler 01", "Sales manager 01" | 6 one word | About 40 strings, most in client-facing words and the claim steps; several specs assert them | Choose "account handler" in full everywhere and change in one pass, with the specs |
| L8 | Public journeys, client and company apps | "quote" and "quotation" for the document ("Get a motor quote", "Quote a new fleet" over "Request a quotation for more vehicles.", "Online quote", "Quick motor quote", "Quote links") | 6 one word | Both are in use as verb and noun across about 60 strings | Use "quotation" for the paper and "quote" only as the verb |
| L9 | Client app, Documents and company Members | "Digital insurance cards" (customer) and "E-card" (company) for the same card | 6 one word | Two different modules | Pick "E-card" |
| L10 | Demo labels | "Demo: ..." (most pages), "(Demo)", "(simulated)" and lower-case "(demo)" ("Record premium paid (demo)", "Sent to the insurer (demo)", "Open the invite link (demo)") | 4/6 | "(demo)" with a small d is the suffix the whole product uses, the bank included; broker strings are mixed with shared ones | Capital D in the broker strings if the owner wants it uniform |
| L11 | Premium links and WhatsApp messages (principal broker) | "WhatsApp" named as a channel on about 20 pages, always beside "Demo: nothing was sent" | 3 real name | WhatsApp is a brand but not an insurer, bank, regulator, payment provider or competitor; the DEMO-SCRIPT already says "WhatsApp ... simulated" | Keep, or say "chat message" |
| L12 | Quotation builder and Your quotes (staff, public motor) | Badge "Lowest price"; "Cheapest first" | 5 promise (soft) | A comparison label of the five demo insurers, not a promise; `e2e/broker-funnel.spec.ts` asserts it | "Lowest of these quotes" if the owner is wary |
| L13 | Group medical, Upload a census file | "Sample file, first line: name, relation, dob, gender, emirates_id, visa_expiry, ..." | 7 snake_case | These are the real CSV column names the parser needs | Keep |
| L14 | Group medical request (public) | Age bands read out of order: "31-40: 2, 0-17: 1, 18-30: 2, 41-50: 3" | 7 | Needs a sort, which is logic | Sort by band start |
| L15 | Seat names | Door says "Sales team manager" and "Salesperson"; the palette and menu say "Team manager" and "Employee" for the same people (Vikram Menon, Jerome Castillo) | 6 one word | Shell seat names | As L1 |
| L16 | Claims desk, claim page, Timeline tab click | One crawl read the text "broker-claimdesk" after clicking Timeline | 7 raw id | Not reproduced by opening the page again | Check by hand once |

## Specs whose assertions changed

| Spec | Old words | New words |
|---|---|---|
| `e2e/broker-start.spec.ts` (five places) | `/I am a customer/` | `/I am a client/` |

No other spec or unit test asserted a changed word.

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | Passed: line length ok (max 80) |
| `pnpm -r typecheck` | Passed (apps/web, apps/mobile, packages/api, packages/mcp) |
| `npx vitest run` on `broker-*`, `crm-*`, `arabic-audit`, `arabic-surfaces`, `module-*`, `kernel-registry`, `boundaries`, `style-rules`, `ui-conformance` | Passed: 110 files, 1546 tests |
| `E2E_COMPANY=broker E2E_PORT=4482 node scripts/e2e-shard.mjs broker` | 303 passed, 1 skipped, **6 failed**, all in `e2e/broker-fx1.spec.ts` (3 tests, desktop and phone). They fail the same way on `claude/broker-int` at 82954173c without any change of mine (run again with my edits stashed: the same 6, 303 passed). Cause: they sign in as the `employee` seat, which is now Jerome Castillo, an account handler who sees only his own book, so the new online client "fnc-0001" reads "Not in your book" and `#/crm/issue` has no "Place with insurer". Not a wording problem, so not changed here |
| `E2E_PORT=4481 node scripts/e2e-shard.mjs golden` (no `GOLDEN_WRITE`) | Passed, unchanged: hr and gm |
| Merge of `origin/claude/broker-int` | Already up to date (no commit newer than 82954173c) |

The six `broker-fx1` failures need an owner decision: either the spec signs
in as a seat that sees the new client (the principal broker), or the
online lead is assigned to Jerome. Until then the broker shard cannot go
green.
