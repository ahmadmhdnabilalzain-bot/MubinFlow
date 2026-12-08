STATUS: DONE

# Broker edition: handover (H1)

Written on branch `claude/broker-h1`, from `origin/claude/broker-int`.
Written from the reports in `docs/broker/reports/`, the run logs
(`docs/broker/runs/S1.md` here; V2, V4, AW1, AW2, AW3 on their own
branches), `ROUTES.md`, `DATA.md`, `SECTORS.md` and the code. No product
code was changed and no check was run for this document: every exit code
quoted is the one a report gives. Where I could not confirm a thing from
a report or the code, it says **not confirmed**.

Part A is for the owner. Part B is for the next engineer.

---

# Part A: for the owner

## 1. What the broker edition is

The broker edition is the existing HR and payroll product with a second
kind of company added: a UAE insurance **broker** that sells motor and
medical cover. A broker places a client's risk with insurers and earns
commission from them. It does not carry the risk itself, so it has its
own sector in the code, its own data, its own pages and its own words.

Its demo company is **Sahra Demo Insurance Brokers** (Dubai, Business
Bay). It is the company the site opens on. It has 31 staff, 120 clients,
117 policies, quotations, claims, renewals, premiums and insurer
commission statements. All of it is invented.

The bank demo, **Zarqan Demo Bank**, is unchanged. It is still in the
product as the fixture the old test suite was written against. A broker
visitor never meets it unless they type its direct link. The controller's
brief made this a rule for every merge: the bank's headline figures stay
as they were (net 933,730.94; gross 938,680.94; file 908,430.94 with
25,300.00 held; Oct vs Sep -19,669.06; leaver 191,702.27; HR "4 waiting"),
and the bank's golden text files stay byte-identical. Section 5 says how
that is protected. The reports say the golden check passed at each merge
point they ran it; I did not re-run it for this document.

## 2. How to open it

| Address | Opens |
|---|---|
| the plain address, for example `/` | the broker, Sahra Demo (the default company) |
| `/?tenant=sahra` | the broker, named explicitly |
| `/?tenant=zarqan` | the bank, Zarqan Demo (internal direct link) |

An unknown company word falls back to the default company. There is no
company picker on the screen, so nothing about the bank is offered to a
client. (`apps/web/src/tenant/tenant.ts`; F0a report, "Controller changes".)

The site is not wired to a person's login. You choose who you are at the
**sign-in screen**, and afterwards from the **role menu** at the top of
the page. The seat names below are the broker's own words
(`apps/web/src/i18n/en/shell.ts`: `roleBrokerGm`, `roleBrokerManager`,
`roleBrokerEmployee`). I did not click through the sign-in screen for
this document, so how each seat is labelled on it is **not confirmed**
beyond what the reports say.

| Seat (what the screen says) | Code name | What it sees first and uses |
|---|---|---|
| Principal broker | `gm` | The whole book: policies in force, annual premium, renewals due in 15, 30 and 45 days, overdue premiums, claims past the insurer follow-up target, commission differences waiting for sign-off, cross-sell chances. Can open every broker page, including the insurer follow-up targets and the audit and consent pages. |
| Sales team manager | `manager` | The team pipeline by stage; quotations waiting for the client, past their day, or accepted and ready to place; renewals at risk. Can open insights and audit and consent. |
| Account handler (also the producer) | `employee` | "My" quotations, renewals, open claims, overdue premiums; messages waiting for a reply; group medical changes. Builds quotations, handles claims, sends the client's app invite. |
| Finance officer (the demo signs in as George) | `finance_officer` | Premiums due and overdue, payment links sent, insurer statements to reconcile, group medical changes to invoice. Can reconcile and sign off statements; the ledger and journals. |
| Accountant (the demo signs in as Khalfan) | `accountant` | The same back-office Home, read-only on statements (no Sign off button). Cannot open Insights (AW3 walk). |
| HR | `hr` | HR keeps the shared HR Home. Can open Clients and Premiums (read), the CRM, and the people and pay pages. Refused on claims, quotations, group medical, fleets, comms and renewals pages. |
| IT | `it` | IT keeps the shared IT Home. Sees no money: pages that carry amounts refuse it. |
| Client (the client app) | `client:<household head>` | Only seven buttons: Home, Cover, Claims, Payments, Documents, Messages, Profile. Only that household's own records. No search, bell or role menu. |

Sources: J1 report (Homes and seat names), W6, W8, W14 and W15a reports
(who is refused), AW3 run (George and Khalfan), S1 run (client). The
"signs in as George / Khalfan" names come from the run logs; the seat
names themselves are the controller's, not mine to confirm.

**The client app.** There are two ways in.
1. From the sign-in screen: a demo client is offered
   (`DEMO_CLIENT_ID`, client cli-053, Faisal Barakat; the shell code
   builds its entry, `apps/web/src/shell/SignIn.tsx`). The stored sign-in
   word is `client:<id>`.
2. From an **app invite**: staff open `#/broker-access/clients` (Principal
   broker, Sales team manager or Account handler) and press Send on a
   client. The button stays disabled, with the reason beside it, until
   the first premium is paid, and a household with an overdue premium is
   not invite-ready (C1 report). The invite link is
   `#/client-invite/<token>`.

Only a **household head who is an individual** can sign in. A company
client cannot (deny by default, W15a and S1). Arabic is parked: the
client app shows English to an Arabic reader.

## 3. Every module

"Seats" lists who can open the module's pages. `gm`, `manager` and
`employee` are the Principal broker, Sales team manager and Account
handler. "back office" is `finance_officer` and `accountant`. Every module
below is on for the broker sector only and off for bank, insurer and sme
(`sectors: ["broker"]` in each `module.ts`, except where noted). A bank
seat gets the "not on for your company" page, or never sees the link.

Routes: both spellings work for most modules (`#/broker/quotes` and
`#/broker-quotes`; the alias is made in `apps/web/src/demo/route.ts`).
The "Real section" table in `docs/broker/ROUTES.md` says which modules
have an alias and which do not (`bkprem` has none). Where ROUTES.md and a
builder's report differ, I used ROUTES.md (later, by J2).

| Module id | Route(s) | Owner feature it covers | Seats |
|---|---|---|---|
| `broker-clients` (W1) | `#/broker/clients`; `#/broker/clients/<id>` and `/policy/<id>`, `/vehicle/<id>`, `/document/<id>` | Client 360: one profile with contact, household or company tree, dependants, vehicles, policies, claims, message timeline, consent, past-due banner, cross-sell flags | gm, manager, employee, hr |
| `broker-renewals` (W2, W2b) | `#/broker/renewals` | Renewals: 45/30/15-day reminders, due list, lapse list, vehicle registration deadline, "Start renewal quotation" | gm, manager, employee. The producer's bell and To-do were reported **not wired** by W2; W2b and B1 later added renewal tasks (B1 says producer To-do rows exist). **Not confirmed** by me. |
| `crm-broker` and the CRM (W3, J1) | `#/crm/pipeline`, `#/crm/renewals`, `#/crm/opportunities/<b-id>`, `#/crm/leads/<b-lead-id>`, `#/crm/issue` | Pipeline in the broker's stages (lead intake, risk assessment, insurer submission, quote comparison, binding, issuance); Bind and issue; certificate and invoice on payment | Every staff seat except IT and the read-only board (`crmAccess`, J1). Broker company only. |
| `broker-quotes` (W12a, W12b) | `#/broker/quotes`, `#/broker/quotes/new` (`?client=` or `?renew=`), `#/broker/quotes/<id>` | The quotation builder: motor and medical, a panel of six fictional insurers, up to three options, a recommended one, broker fee, 5% VAT, versions, printable, share by email or WhatsApp (simulated), accept or decline | gm, manager, employee. A back-office seat opened `#/broker/quotes/new` in the AW1 walk. |
| `broker-docs` (W4) | `#/broker/docs/scan`, `#/broker/docs/onboarding[/<client>]` | Document scan (SAMPLE registration card, Emirates ID, licence) into fields for the handler to confirm; onboarding: intake questionnaire, welcome pack, document requests | gm, manager, employee |
| `broker-comms` (W5) | `#/broker/comms/client`, `/client/<id>`, `/templates` | One message timeline per client (calls, SMS, email, WhatsApp, all simulated); call log with recording consent; message templates | gm, manager, employee |
| `broker-medical-claims` (W6) | `#/broker/medical-claims`, `/<id>` | Medical reimbursement claims and pre-authorisations with the health administrator; follow-up log; status the handler tells the client | gm, manager, employee |
| `broker-motorclaims` (W13a) | `#/broker/motorclaims/claims`, `/claims/<id>`, `/intake[/<policy>]` | Motor claims: guided intake, police report reader (simulated, SAMPLE report), photos, policy rules banner, routing, garage repair and tracker | gm, manager, employee |
| `broker-motorclaims-reimburse`, `-total-loss` (W13b) | the claim page, on the cash and total-loss routes | Cash reimbursement (eligibility, checklist, claim packet); total loss (payout calculator, checklist, settled leads to a replacement-vehicle lead and an unused-premium figure) | gm, manager, employee; IT reads but cannot change |
| `broker-claimdesk` (W14) | `#/broker/claimdesk/board`, `/inbox`, `/claim/<id>[/send\|timeline\|follow]`, `/settings` | The claims desk: one-press dispatch to the insurer (simulated), shared claims inbox with reply matching and a "to file" list, follow-up timers per insurer from the demo clock | gm, manager, employee; the `settings` page only gm and manager |
| `broker-group-medical` (W7) | `#/broker/group-medical`, `/<company>[/tab]` (tabs include `endorsements`) | Group medical: census, additions (joiner, newborn), deletions (leaver), pro-rata endorsement calculator, Emirates ID and visa-linked cover deadlines | gm, manager, employee |
| `broker-fleets` (W8) | `#/broker/fleets`, `/<key>` | Vehicles grouped under a company or family, multi-car discount, fleet renewal in one step | gm, manager, employee |
| `broker-premiums` (W9b) | `#/bkprem/premiums`, `/past-due`, `/invoice/<id>`, `/cash` | Premium invoices, overdue list, payment links and instalments (simulated, "card, wallet or instalments"), receipts, cash flow by line | gm, manager, employee, hr, back office (grants in `nav/seats.ts`); not IT |
| `broker-commission` (W9a) | `#/broker/commissions/overview`, `/statements`, `/statements/<id>`, `/expected`, `/splits`, `/vat` | Expected against received commission per insurer statement, reconciliation, producer splits, 5% VAT on brokerage income | gm and back office; the accountant is read-only |
| `broker-insights` (W10) | `#/broker/insights` | Book growth, insurer profitability, retention, cash flow by line, lead scoring, churn risk on renewals, cross-sell list. Each figure carries its working. | gm, manager |
| `broker-compliance` (W11) | `#/broker/compliance/<tab>` (`activity` default, `consent`, and more) | Timestamped activity log for broker records, consent records, document store per client, second step at sign-in per seat | gm, manager |
| `broker-client`, `broker-portal` (W15a, W15b, C1) | `#/client`, `/cover`, `/claims`, `/payments`, `/documents`, `/messages`, `/profile`; `#/client-invite/<token>`; staff: `#/broker-access/clients` | The client app: cover, network, benefits, terms, claims (including a motor claim from the phone), payments, documents, invite after the first payment | Client seat (own household only); staff page: gm, manager, employee |
| `broker-shell` | `#/broker/...` | The one route section that carries the `broker` pages (clients, quotes, renewals, compliance) | not a page; routing only |
| `home/broker` (J1) | `#/home` | A different Home for each of the four staff seat groups | per seat |
| `broker-links` (J2) | no route | One table of every record link, so every row opens its page | no seat sees a link its own page would refuse |
| `commissions`, `regulated-roles` | (shared modules) | Producer commission plans and the record-keeping role register. Already existed for the insurer; turned on for the broker. | per the shared module |

Not a module of its own but built for the broker: the broker words, the
31 broker staff, and the broker versions of positions, goals, hiring,
learning, letters, governance and the daily-work lists (DB1 to DB8, B1 to
B3, F1).

## 4. The data

**Everything is fictional.** Every insurer, health administrator (TPA),
hospital, garage, company and person is invented, and every company name
carries the word "Demo" (pattern "Najma Demo Insurance"). Payment links
point at `pay.demo.example`. Sample documents are metadata only; any
picture is drawn plainly and marked "SAMPLE - fictional". Every
integration (insurer panel, calls, SMS, email, WhatsApp, scanning,
payment links, instalments) is simulated and says so in one line on the
screen ("Demo: ..."). Nothing on a page says it is connected to anything.

**Deterministic.** The data comes from fixed seeds
(`SEED` 5101 to 5111 in `packages/demo-data/src/broker/util.ts`), never
from `Math.random` or a clock.

**The demo clock.** Today is **27 October 2026** (a Tuesday), `BROKER_NOW`
10:00. Nothing is stamped after that time. Product code never reads the
real clock outside `main.tsx`; it reads the demo clock (a controller rule).

Key figures, from `docs/broker/DATA.md` (pinned in
`packages/demo-data/tests/broker-data.test.ts`; fils are whole numbers
under the hood):

| Thing | Figure |
|---|---|
| Staff | 31 (a PB-01 principal broker, an SM-01 sales manager, three producers, two handlers, two back office, and the rest) |
| Reference | 6 insurers (1 takaful), 3 TPAs, 3 networks, 18 facilities |
| Clients | 120 (15 companies, 105 people); 25 households; 402 consents |
| Vehicles | 90 (AED 8,114,000.00 insured value); fleets of 20 and 12 |
| Group medical members | 294 across six companies |
| Policies | 117: live 59, renewal-due 23, lapsed 8, cancelled 5, prior terms 22 |
| In force | 82 policies; net premium AED 2,166,369.00 (motor AED 185,638.00; medical AED 1,980,731.00) |
| Renewals due | 34 in 90 days; 23 in 45; 15 in 30; 7 in 15 |
| Opportunities | 42; quotations 22 (accepted 11, shared 2, expired 9) |
| Claims | 43: motor 25 (garage 11, cash 8, total loss 6), medical reimbursement 10, pre-authorisation 8 |
| Invoices | 127; 6 clients past due, AED 45,659.25 (P1 pinned this; the biggest is cli-053) |
| Commission | 132 expected records; six October statements; four planted mismatches (one each: missing policy, clawback, wrong rate, not in book) |
| Messages | 605 (WhatsApp 263, call 150, email 140, SMS 52) |

If you change a seed or a rule these numbers move; DATA.md says to update
the pins and the page in the same commit. A caution: reports written
earlier quote older figures (J1: AED 2,166,355.00 in force and AED
45,606.75 overdue). AW3 found the demo script out of date for the same
reason. DATA.md and the P1 pin are the later numbers. A file
`docs/broker/DEMO-SCRIPT.md` is named in AW3 but is **not on this
branch** (not confirmed where it lives).

Names are unique across everyone in the book (DN1), so the duplicate
"Faisal Barakat" that V2 found should be gone. **Not confirmed** by a
walk since.

## 5. Rules that keep the bank safe

These are the rules the broker work had to obey. They are checked by
tests, not by trust.

1. **The sector gate.** One reader decides whether a module is on:
   `enabledIn(config, id, manifests)` in
   `packages/tenant/src/registry.ts`, called through
   `apps/web/src/tenant/modules.ts`. Navigation, search, report lists,
   Home tiles, the inbox, the bell and the route guard all ask it. Every
   broker module says `sectors: ["broker"]`, so it is off for the bank,
   the insurer and sme. `docs/broker/SECTORS.md` gives an explicit answer
   for each of the 199 modules (ON, ON with broker data needed, OFF). A
   few shared modules are OFF for the broker: `pos`, `labour`,
   `sales-commission`, `acct-split`, `bank-status`. Tests:
   `tests/unit/tenant-broker.test.tsx` and `tenants-three.test.tsx`.
2. **The golden shard.** `apps/web/e2e/golden/*` holds the bank's
   headline text. It is never regenerated. Run the golden shard without
   `GOLDEN_WRITE`: it must pass with the files untouched.
3. **`E2E_COMPANY=broker` builds.** The browser suite was written against
   the bank. The runner (`apps/web/scripts/e2e-shard.mjs`) builds the app
   for the bank by default. With `E2E_COMPANY=broker` it builds for the
   broker, so the broker's own specs run against the broker. A broker
   build and a bank build are never mixed up: the source id carries
   `~sahra` (`companyOfEnv` in `scripts/build-stamp.mjs`).
4. **`VITE_DEFAULT_COMPANY` in the e2e runner.** The deployed app opens on
   the broker. To keep the old suite on the bank without editing a single
   spec, the runner sets `VITE_DEFAULT_COMPANY` to `zarqan` (or `sahra`
   when `E2E_COMPANY=broker`), in the build **and** in the Playwright
   process (the K1 fix: the build was pinned but the process was not, so
   specs read the broker's data while the page showed the bank, and 8
   action-first tests failed). The unit tests pin the bank the same way in
   `apps/web/vitest.config.ts`.
   Against a preview server you started yourself (`E2E_BASE_URL`), the
   company of that build applies.
5. **`content(key, shipped)`.** The way the broker gets its own words and
   seeds without touching the bank's
   (`packages/demo-data/src/workforce.ts`). Each place that read a bank
   table now calls `content(key, shipped)`. It returns the active
   company's table for that key if one is registered, else the shipped
   (bank) table, so the bank's strings stay byte-identical. Broker tables
   register from `packages/demo-data/src/broker-content/<area>.ts` with
   `registerContent("broker", key, table)`; registering the same id and
   key twice throws `DEMO_CONTENT_TWICE`. Call `content` inside a
   function, never at module load. `broker-content/index.ts` has one
   `import "./<area>";` line per area file. Tests:
   `content-mechanism.test.ts`, `broker-positions.test.ts`.
6. **`sideEffects` in `packages/demo-data/package.json`.** It must read
   `"sideEffects": ["./src/broker-content/*.ts"]`. Why it matters: the
   broker's content files do their work by being **imported**
   (they call `registerContent` as they load). The package used to say
   `"sideEffects": false`, which tells the bundler that an import nobody
   uses by name can be thrown away. In a production build the bundler
   then dropped the broker content files, and the deployed broker quietly
   showed the bank's words, while the unit tests (which do not bundle)
   still passed. B2 found and fixed this. If you add a new kind of file
   that works by being imported, list it here too, or the production build
   will lose it and no unit test will tell you.
7. **Others from the brief.** Every new module is off for bank, insurer and
   sme. No edit to an existing test to make it pass, and no weakened,
   skipped or deleted test, and no allow-list or baseline entry. Several
   reports record the one-line additions they made to shared lists such as
   the boundaries list (`tests/unit/boundaries.test.ts`) and the
   crm-removal list; those are the visible exceptions (W9b, W15a, J1,
   S1). The controller should confirm J1's and S1's entries are
   acceptable (J1 asked).

---

# Part B: for the next engineer

## 6. How to run the checks

From the repository root unless stated. All real exit codes in the
reports came from these.

```
pnpm install --frozen-lockfile
pnpm -r typecheck                        # all packages
rm -rf apps/web/e2e-progress; pnpm lines # 80-column limit on code
cd apps/web
npx vitest run tests/unit/<file>.test.ts # whole files, never -t
node scripts/e2e-shard.mjs verify        # every test is in a shard once
```

- **Unit tests.** The web unit suite is large (the F0a report counted 768
  files, 9,442 tests). Run it in batches of whole files, each under
  roughly 8 minutes, rather than all at once on a small machine. Package
  tests run per package (`cd packages/demo-data && npx vitest run`).
  `apps/web/vitest.config.ts` pins `VITE_DEFAULT_COMPANY=zarqan`.
- **Broker browser shards, in both builds.** Start the one preview server
  with `node scripts/e2e-shard.mjs serve` from `apps/web`; stop it with
  `stop` before switching builds (a server left running makes the next run
  fail; W6, S1).
  - Broker build: `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker`.
    Each broker spec is listed in `apps/web/e2e/shards.d/broker*.json`
    and runs in the `broker` shard.
  - Bank build: `node scripts/e2e-shard.mjs core` and the others run
    against the bank, and the shard `security-controls` holds the
    broker-client and broker-portal specs and the "bank has no client
    seat" tests, which need the bank build.
  - Specs that check a bank seat open the bank by `?tenant=zarqan`
    (F3 fixed the ones that used a plain address).
- **Golden.** `node scripts/e2e-shard.mjs golden` WITHOUT `GOLDEN_WRITE`.
  It takes about 10 minutes (reports: 634 to 644 s) and must pass with
  `apps/web/e2e/golden/*` untouched. Start long runs detached and poll.
- **Other.** `node --test scripts/e2e-shards.test.mjs` checks the runner.
- Phone: specs run at desktop and phone; broker pages are checked for no
  sideways scroll at 390 and 1440 px, and Hide amounts masks every money
  figure (the one exception reported is the client app, below).

Last recorded full set (S1, 7 December, after its second merge of
`broker-int`): typecheck 0; lines 0; 24 unit files (437 tests) 0; broker
shard 0 (135 passed, 1 skipped); security-controls 0; golden 0. K1 and X1
and QX1 record the same style of set. I did not run any of them again.

## 7. Where to extend

- **A new broker page.** Copy `apps/web/src/commissions` (a small module:
  `module.ts`, `module.ui.tsx`, `areas.ts`, `audit.ts`, `docs.ts`,
  `kernel.expect.ts`). Set `sectors: ["broker"]`. Use the kit
  (`apps/web/src/ui/kit`) and templates (`ui/templates`). Add the module
  to `docs/specs/module-inventory-map.md`. Add a unit test and a spec
  (`e2e/broker-<name>.spec.ts`) and list it in
  `e2e/shards.d/<name>.json`.
- **A route section is one path segment and must be unique.** Two
  modules claiming `broker` crashed the app (X1 fixed it; `broker-shell`
  owns it). That is why several modules use their own section
  (`broker-commissions`, `bkprem`, `broker-fleets`...) with an alias
  made in `demo/route.ts`.
- **A new link.** Add it to the table in
  `apps/web/src/broker-links/targets.ts` (`KINDS`, `LISTS`) and build it
  with `useLinks()` / `hrefOf`. A unit test checks the table against
  `ROUTES.md`.
- **A new broker word or seed.** Use `content(key, shipped)` (section 5),
  and a file in `packages/demo-data/src/broker-content/`.
- **Money** is integer fils through the engine (`fils`, `mulDiv`).
- **Seats.** No new seat roles. Client access is deny-by-default, in one
  place (`broker-client/access.ts`), and its data in one door
  (`broker-client/scope.ts`: `clientView`). Never add a field for
  commission or staff to the client view types (S1 found and fixed two
  leaks there).
- **Database.** `packages/api/migrations/2001_tenant_profile.sql` has
  `CHECK (sector IN ('bank','insurer','sme'))`. A real stored tenant
  cannot be `broker` until a migration widens it (F0a, left open). The
  demo does not use that table.

## 8. Known limits and open items

Honest list. "Reported" means a report said it; "not confirmed" means I
could not tell from a report or the code whether it has since been fixed.
Reports are from the day each session ran; later merges fixed some.

### Decisions the owner is waiting on

1. **Fault slip colour meanings** (green, red, white). Placeholders still
   read "to be confirmed by the owner" (W13a, W13b, W13c; AW2 saw it on
   screen). The owner must confirm before any client sees them.
2. **Cash settlement wording** on screen (W13b).
3. **Premium VAT: whose VAT it is** (W9b, to put to the owner).
4. **Client "Fees" line.** The client sees the broker fee they are billed;
   the fee an insurer pays the broker is not in their view. Left as is;
   hide it if the owner prefers (S1).
5. **Client app and Hide amounts.** V2 found the client seat has no
   Hide amounts control and shows its own premiums unmasked. Whether that
   is intended is open (not confirmed since).
6. **Emiratisation for a broker.** Whether the general rule applies, and
   which target the HR page opens with, needs an owner ruling (DB6,
   F0a). The page opens with the bank's sector target until HR changes
   it; HR pickers still list bank, insurer, sme (F0a).
7. **Authority words in letters.** `wpe-gov-letters.ts` uses "Labour
   ministry", "Tax authority" and "Immigration authority" as generic
   descriptions (DB5). Confirm they are acceptable. V4 also saw a fine
   amount and "ICP" on `#/labourrules/exit`, which the brief forbids.
8. **Shared pages a broker reaches.** Payroll, HR and purchase pages are
   reachable from the broker's Home and navigation (V2). Whether to keep
   them is for the controller.
9. **The reconstructed demo script.** `DEMO-SCRIPT.md` is not on this
   branch; its figures were out of date when AW3 read it.

### Bank wording still in the broker company

- `apps/web/src/talentx/succession/seed.ts` still has branch and
  branch-manager wording; nobody owns it (DB3, DB4).
- `talentx/devplan/skills.ts` (skill "credit") and the devplan seed
  ("Payment controls course") (DB3, DB4).
- `wpf-signing.ts` still lists bank names and bank systems on letters;
  the device list label (`wpd-templates.ts`, "Branch reader") can
  disagree with the "Office reader" the broker now shows (DB5, DB7).
- Audit-trail labels in `BranchPay.tsx` and the shifts tab say "Branch
  pay" (B2). Role and job keys such as "teller" remain as keys; the
  visible label is the broker's (DB7).
- V4's final scan, the top hits then: "open to all staff of the bank" on
  `#/okr/departments`; a `zarqan` meeting link on `#/meetings/MT-0001`;
  "Compliance essentials" and "compliance analyst" in learning and
  decisions; "Customer records" on `#/desk/ip-leak`; "customer" in the
  helpdesk. **Not confirmed** whether each is fixed.
- The generic "payroll bank" and "IBAN" wording stays (it is about
  payroll, not the company being a bank).

### Arabic

Parked by the owner. English is shown to an Arabic reader for the broker
(`words.ts` fall back). Strings that repeat English are in the broker
Homes, DB8 seeds and the client app. The mailmerge welcome letter still
says "branch" in Arabic and needs a native review (DB5).

### Behaviour the three story walks found (AW1, AW2, AW3)

The walks were run at an earlier commit; C1, P1, Q1, QX1, L3 and S1 fixed
some of them since. Treat this as a checklist to re-walk, not as
today's state.

Reported as fixed by a later report:
- Client could not start a motor claim, or a client's medical claim was
  lost (AW2 6, 7): C1 added the motor claim form; a client medical claim
  is kept in the story (commit "Client medical claim kept in the story").
- Client payment not reaching staff, certificates before payment, invite
  for a client with an overdue premium (AW1 5, 6, 8): C1.
- Past due disagreeing between pages (AW3 1): P1 (one selector).
- Accepted quotation going nowhere, "Issue policy number" dead for the
  account handler, quotation lost on reload (AW1 3, 4, 9): Q1 and QX1
  (the handler's button is now disabled with a reason; the CRM's owner
  rule was not changed, so only a manager or the principal broker can
  issue the seeded opportunities).
- Pipeline owners that are not any seat (AW1): L3.
- Staff slot codes in the client view, another client's invite link
  (S1): fixed in S1.

Still open as reported (not confirmed fixed):
- Instalment plan re-cut after each payment, so a paid instalment changes
  and the invoice can end overpaid (AW1 1, AW3 3).
- Client app has no quotation page (AW1 2).
- Bind and issue is separate from the premium invoices (AW1 7).
- Invoice status pill says "Open" in every state; no premium and VAT
  lines on the invoice page; no live "record a payment", "part payment"
  or "cancellation" (AW3 5, 6, 8).
- A new group medical endorsement charge does not reach accounts, and
  commission is not in the ledger journals; Reports and Ledger tabs for
  the back office open payroll first (AW3 2, 7, 10).
- Garage claims cannot be closed; medical claims cannot be moved by a
  button; claims desk and claim pages show different statuses after a
  send; claims desk follow-up hours disagree with the settings page
  (register 48 against 24); Home and the desk count different "past
  target" numbers; intake lists only the first 12 policies; a new claim
  does not reach Client 360 (AW2 1 to 5, 8, 9).
- A staff member and a client are both called Anand Iyer (AW3, 72);
  **not confirmed** whether DN1 covers staff names.
- Smaller words and date items in AW2 (10) and AW3 ("1 lines", "+769.2%
  against a year ago", mixed date formats).
- L2 listed items it did not fix: the "+768.7%" KPI on insights, the
  pipeline board overflowing at 1440 px, 23 small controls under 44 px on
  quotation creation, the insights tab cue.

### Test and build state

- L2 reported **17 browser specs** in broker-client, broker-clients,
  broker-fleets and broker-portal failing on the base branch before its
  work (STATUS NOT DONE). Later reports (F3, C1, S1) fixed or re-ran some
  of those specs. **Not confirmed** that all 17 are green now. Re-run the
  broker shard.
- X1's list of unit failures it did not own (arabic-audit in
  `broker-renewals`, style-rules and rtl-css in `broker-renewals`,
  `module-state` for `broker-shell/BrokerView.tsx`,
  `broker-motorclaims-source` expecting only `live` policies) was written
  against an earlier commit. **Not confirmed** whether they are fixed.
- F2's report is STATUS NOT DONE for one test in
  `broker-motorclaims-source.test.ts` caused by an X1 change.
- `crm-removal.test.ts` and `boundaries.test.ts` carry entries added by
  builders (see section 5, point 7); the controller was asked to confirm.
- `pay-extras.json` in `e2e/leak-routes.s` is hand kept; the generator
  deletes it, so restore it after `LEAK_ROUTES_WRITE=1` (F0c).
- The existing generic walks (`leak-scan`, `no-blank-page`,
  `no-dead-clicks`, `scenario-flows`) list the other demo companies, not
  `sahra`. The broker has its own walks in the run logs; adding `sahra` to
  the generic ones was left for a later pass (F0a, W15a).

### Not built, or simplified on purpose

- Refunds are not modelled (`refunded` is never produced) (W9b).
- No PDF of an invoice or certificate beyond the report templates' own
  download (W9a, W9b).
- A client-submitted claim is not routed until the handler confirms the
  report fields; the desk starts the insurer timers when it is sent (C1).
- Document files cannot be opened; only metadata and SAMPLE drawings
  (W11).
- "My" figures on the account handler's Home are the first producer's
  (PR-01): the data has no link from the signed-in person to a staff slot
  (J1).
- The sample book has no open group medical endorsement in the live
  queue, so the Home tile reads 0 while the back-office To-do can show
  the book's confirmed ones (B1).
- A company client cannot sign in to the client app (W15a).
- Fleet renewal "in one step" records a renewal start, not a quotation
  (W8).
- All integrations are simulated, by design.

### What I did not check

I did not open the site, sign in as any seat, or run any test for this
document. The route tables, seat lists and figures are from the reports,
`ROUTES.md`, `DATA.md`, `SECTORS.md` and the code. I read all reports'
status lines and their "open" sections; where a report's detail went
beyond what this document needs, I summarised. The V2, V4 and AW run logs
are on their own branches and were read from there.
