STATUS: DONE

# D0b: bank wording and bank data still hard-coded in apps/web/src

Audit scout D0b (broker edition). No product code changed. Branch `claude/broker-d0b` from `origin/claude/broker-main` (de01a90b). Brief read: docs/briefs/BROKER.md and BROKER-PLAN.md (on bd31155; not on broker-main), and WORKER-RULES.md "Hard rules" (on bd31155).

## 1. Method and counts

- Search: case-insensitive word match in `apps/web/src`, `.ts` and `.tsx` only (CSS excluded, no tests under src). Terms: bank, banks, banking, Zarqan, branch, teller, deposit, loan, account opening, relationship manager, retail banking, treasury, central bank, CBUAE, ATM, card, and the three figures as literals.
- Raw matching lines: 7,657. Of these, about 5,940 are "card" only: the UI `Card` component, `.card` class names, and labour, access and fuel cards. Not bank cards. Zero hits for debit, credit or ATM card wording.
- Non-card bank-term lines: 1,716. Split: 206 i18n lines (en 175, ar 31), 467 code lines where the term is in a string or JSX text, 649 identifier or i18n-key lines (not text a user reads), 394 code comments (not shown to users).
- Visible candidates: 673 (i18n + string/JSX literals). Every one is listed in section 6 with file:line, whether a user sees it, its class, and the broker wording or action. Comments and identifier or key lines are counted per module in section 4 but not listed one by one.
- Class of each line (first match wins): ZARQAN, REGULATOR (central bank, CBUAE), BANK-ONLY-TERM (teller, treasury, deposit, relationship manager, ATM, retail banking, account opening), PAYROLL-BANK (payrollBank, salary file, WPS, {bank}), EMPLOYEE-BANK (bank details, bank account, IBAN, SWIFT), BANK-RECON-FEED (bank reconciliation, statement, feed, charge), BANK-OTHER (other "bank" wording), LOAN, BRANCH.
- Route and module: the module is the top folder under apps/web/src. Route is named only where the file states it (for example `#/bankchan`, `#/payhist/banks`).

## 2. Answer in brief

- **The bank figures are not literals in the app.** 933,730.94, 908,430.94 and 938,680.94 appear in no live code. They occur only in comments and examples (gexport/model.ts:18, labourrules/model.ts:293, lib/csv.ts:11, resign/leaver.ts:25, payfx/leaver.ts:12, payrun/FixStep.tsx:47, ui/mask.ts:39). The headline figures come from the Zarqan seed in demo/data and packages/demo-data. Nothing to remove for the figures, but the broker must not reuse that seed.
- **The Zarqan identity is hard-coded in the default demo data**, not read from the tenant: apps/web/src/demo/data/entities-group.ts:27-76 (names, letterheads, WPS establishment, bank name, e-mail domains), helpdesk/seed.ts:108, books/recurring seed comments, entities/seed.ts. Users see these on the default company.
- **The biggest user-visible bank wording is in four modules:** shifts (branch wording), demo (Zarqan story), intel (CBUAE and Central Bank steps) and nav (menu keywords that name the Central Bank and CBUAE). Most of the branch and loan wording is generic and stays.
- **Bank-only by nature, OFF for broker:** bankchan (direct bank payment channel), payhist Banks page (SWIFT checks), pay/commission (sectors: bank), intel CBUAE workforce and F&P exit steps, emirati CBUAE 6/2025 sector target. Section 3.
- **Tenant layer problems that matter more than wording** (decisions in section 5): say.ts:28 gives "the Central Bank" to any profile except sme; workforce.ts:22-27 gives a broker the bank workforce; tenants.ts:28 makes zarqan the default.

## 3. Modules bank-only by nature: OFF for broker

| Module | Where | Why bank-only | Broker |
|---|---|---|---|
| bankchan (+ bankchan/status) | apps/web/src/bankchan/*, `#/bankchan`; status module sectors: [] (bankchan/status/module.ts:14) | Salary file sent to a bank through a Demo connector ("Direct bank payment"). | OFF. Keep the Demo connector wording only if the payroll channel is kept. |
| payhist Banks page | apps/web/src/payhist/Banks.tsx:28, `#/payhist/banks` | SWIFT code check of bank records. | OFF. The rest of pay history stays. |
| pay/commission | apps/web/src/pay/commission/module.ts:16 (sectors: ["bank"]) | Relationship manager commission. | OFF. Use the commissions module (sectors: ["insurer"], commissions/module.ts:46) or the broker W9 build. |
| intel/workforce CBUAE sector target | intel/workforce/types.ts:34-44, emirati/position.ts:198, emirati/words.ts:30 | CBUAE sector target for banks and insurers (Emiratisation). | OFF. |
| intel/people exit (F&P) | intel/people/modules.ts:79, state.ts:249, docs.ts:22 | Central Bank non-objection for authorised individuals. | OFF. |
| intel/ops "bank" sector option | intel/ops/Settings.tsx:17 | Bank as a sector choice. | Keep the list, add broker. |
| recon and bankfeed | recon/*, bankfeed/* | Bank reconciliation and statement feed. Accounting every company has. | Keep as generic accounting, decide ON or OFF with W9. Not bank-only by nature. |
| loanask, pay loans, payfx | loanask/*, pay/Loans.tsx, payfx/* | Staff loans and deductions. | Keep. Generic payroll. |

## 4. Modules by user-visible hits (most first)

Counts: vis = i18n and string literal lines (the rows in section 6). id = identifier or key lines. com = code comments. Notes say what the hits are and what the broker should do.

| Module | vis | id | com | What the hits are and the broker action |
|---|---:|---:|---:|---|
| shifts | 62 | 80 | 27 | Rota, branch pay, loans of staff between branches. Generic multi-site wording (broker has branches). Teller role seeds: rename to account handler. Sample branch names are demo data. |
| demo | 59 | 57 | 37 | The Zarqan demo story: entities, letterheads, WPS establishments, staff and figures under demo/data. Default-company data. The broker needs its own data set (F0b); Zarqan stays for the bank. |
| intel | 58 | 31 | 18 | Workforce Emiratisation (CBUAE sector target, banks and insurers), Central Bank exit steps (F&P), sector profile lists (bank, insurer, sme), WPS "Bank file check". Bank and insurer regulation: OFF for broker. The sector lists need a broker option. |
| nav | 53 | 11 | 7 | Menu labels, search keywords and seat jobs. Keywords name the Central Bank and CBUAE (nav/areas/intel.ts:60, intel-people.ts:20, intel-workforce.ts:39), and "clawback relationship manager" (pay-variable.ts:40). Remove those for broker; keep generic accounting words. |
| recon | 47 | 23 | 25 | Bank reconciliation of salary payments: bank-only exceptions, bank charges, "Message to {bank}" (payrollBank tenant word). Accounting for any company with a bank account: keep, broker wording generic. Decide ON or OFF with the back-office scope (W9). |
| loanask | 31 | 27 | 19 | Staff loan requests (HR). Generic payroll, no bank wording of its own. Keep for broker. |
| home | 28 | 7 | 21 | Payroll home: bank details hold the run, "Held: bank details". Generic payroll; keep. |
| reports | 20 | 14 | 8 | Loans outstanding and bank account reports. Generic; keep. |
| helpdesk | 20 | 2 | 2 | Sample tickets and requester e-mails (zarqan.example). Digital banking and "Online banking is down" tickets: remove for broker. "Branch card printer" is the staff badge printer: say badge printer. |
| payhist | 19 | 60 | 13 | Pay history. The Banks page (#/payhist/banks) checks SWIFT codes of bank records: bank-only, OFF for broker. The rest of pay history is generic. |
| desk | 19 | 29 | 17 | Cashflow (bank balance, sample bank statement) and bonus branch split. Generic; the bank balance line is a payroll view. Keep. |
| bankfeed | 18 | 3 | 9 | Bank statement feed (Demo connector) for reconciliation. Keep the generic accounting feed for broker if recon is ON; every line says Demo. |
| pay | 16 | 52 | 13 | Staff loan deductions (generic payroll) and the commission module for relationship managers (pay/commission sectors: bank). Commission: OFF for broker; use the insurer commissions module (sectors: insurer) or the broker one (W9). |
| payrun | 16 | 8 | 8 | Pay run wording for the salary file and bank (payrollBank and {bank} tenant words). Keep: the payroll bank is a tenant word, not a client bank. |
| talentx | 14 | 6 | 4 | Succession and development seeds: "Two branches", relationship manager credit risk course. Data only: broker sample data (F0b). |
| people | 13 | 16 | 12 | Staff bank details and branch staff. Generic: keep. |
| setup | 13 | 6 | 3 | Letters ("a bank account"), WPS routing code, pay rules. Generic payroll; keep. |
| bankchan | 12 | 4 | 19 | Direct bank payment channel (salary file sent to a bank through a Demo connector). Payroll channel, bank-only by nature: OFF for broker. |
| payfx | 10 | 16 | 10 | Claims, loans and fines settlement. Generic payroll deductions; keep. |
| budgets | 10 | 0 | 0 | Ledger budget lines, including "Retail and branches". Data: broker sample lines (e.g. "Branches and sales"). |
| misc | 10 | 0 | 0 | Bank account change log wording. Generic; keep. |
| item | 8 | 1 | 6 | "Enter bank details" action. Generic; keep. |
| acct-split | 6 | 6 | 4 | Salary split across bank accounts. Generic payroll; keep. |
| me | 6 | 1 | 0 | Bank tab of my profile and loan line in my pay. Generic; keep. |
| rot | 6 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| recruiting | 5 | 5 | 0 | Sample relationship manager CV (demo/data/recruiting-cv.ts). Data: broker sample (producer). |
| feature-switch | 5 | 4 | 2 | Direct bank payment status, bank changes sign off. Module wording for the bank channel: OFF with bankchan; generic bank details wording kept. |
| preboarding | 5 | 3 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| shell | 5 | 3 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| books | 5 | 0 | 6 | Recurring seed and comments name the Zarqan entity. Demo data; keep the bank story, broker data set in F0b. |
| pro | 4 | 17 | 2 | Pro desk cases (Zarqan) and bank chips for the bank transfer. Chips are generic; cases are demo data. |
| ledger | 4 | 2 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| crm | 3 | 11 | 3 | Opportunities and seats: "savings deposit", "Deposit set-up and advisory", teller and relationship manager seats. Seed data: broker pipeline (F0b) and seat job titles mapped to broker words. |
| projects | 3 | 11 | 0 | Client project "Treasury process map" and its phases and tasks. Demo data: a broker project (claims or renewals process map). |
| mailmerge | 3 | 2 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| bulkexit | 3 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| errors | 3 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| learning | 3 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| security-review | 3 | 0 | 2 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| api | 2 | 10 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| leaveadv | 2 | 10 | 4 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| emirati | 2 | 7 | 1 | CBUAE sector target for banks and insurers (CBUAE 6/2025). OFF for broker. |
| billing | 2 | 6 | 0 | Billing seed: "Treasury process map" project and time. Demo data: same change as projects. |
| dedbasis | 2 | 5 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| ux | 2 | 5 | 0 | Shell words for loan requests and branch wording. Generic; keep. |
| grid | 2 | 4 | 7 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| filedrop | 2 | 3 | 2 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| benchmarks | 2 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| exitdoc | 2 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| geofence | 2 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| meetings | 2 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| review360 | 2 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| welcome | 2 | 0 | 3 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| dataimport | 1 | 18 | 4 | Employee bank column mapping. Generic; keep. |
| tenant | 1 | 3 | 10 | The tenant layer. say.ts regulator() gives "the Central Bank" to every profile except sme: a broker would be told it reports to the Central Bank. workforce.ts falls back to the bank workforce for any non-insurer, non-sme profile. tenants.ts:28 makes zarqan the default. See the decisions section. |
| demo-connectors | 1 | 2 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| second-step | 1 | 2 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| netchange | 1 | 1 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| auditdiff | 1 | 0 | 4 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| contracts | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| directorysync | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| docs | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| errors-gaps | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| flags | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| locationtrail | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| okrops | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| pos | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| resign | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| secip | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| w2f | 1 | 0 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| entities | 0 | 34 | 32 | The Zarqan group entities with letterheads, WPS establishments and e-mail domains (entities/seed.ts). Demo data: broker entity set (F0b) and tenant identity. |
| tempstaff | 0 | 4 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| clock | 0 | 3 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| intranet | 0 | 3 | 2 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| it | 0 | 3 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| asks | 0 | 1 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| config-versions | 0 | 1 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| directory-sync | 0 | 1 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| labourrules | 0 | 1 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| monitor | 0 | 1 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| ops | 0 | 1 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| pdf | 0 | 1 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| postings | 0 | 1 | 0 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| assist | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| autofix | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| components | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| gratacc | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| hrflags | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| messages | 0 | 0 | 5 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| notify | 0 | 0 | 2 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| otherpay | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| purchase | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| time | 0 | 0 | 1 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |
| ui | 0 | 0 | 2 | Generic wording (branch, loan, bank details or payroll bank). Keep; check the lines in section 6. |

## 5. Decisions the controller must take before the broker default

1. **Changing the default tenant breaks the golden walk.** `DEFAULT_TENANT = "zarqan"` (packages/tenant/src/tenants.ts:28). The golden walk opens `/` (apps/web/e2e/golden-text.spec.ts:92), and that line passes no tenant parameter, and the golden text says "Demo tenant, bank sector" (e2e/golden/hr.golden.txt:23475, gm.golden.txt:23070). Making the broker the default by changing that constant would move every golden and break "goldens byte-identical". Options for the owner: (a) keep zarqan as the default URL and open the broker by `?tenant=broker` plus a visible switch on the home page; (b) accept a new broker default and a new broker golden, with the bank golden kept by pinning `?tenant=zarqan` in the walk (this edits the walk, so it needs a decision). Recommendation: (a).
2. **No broker sector exists.** `SECTOR_PROFILES = ["bank", "insurer", "sme"]` (packages/tenant/src/config.ts:10). Every switch on the sector falls back to bank or insurer: tenant/say.ts:28 (regulator: any profile except sme gets "the Central Bank"), tenant/workforce.ts:22-27 (any non-insurer, non-sme profile gets the bank workforce, or DEMO_BANK), intel/governance/modules.ts:14 (`?sector=` defaults to bank), intel/workforce/types.ts:34-44 (profile defaults), emirati/position.ts:198 (banking target for everything that is not insurance). F0a must add the broker profile to each of these before any broker data loads.
3. **Insurer is not a safe base.** The insurer profile already has broker-fee ledger lines (ledger/accounts.ts:281), the commissions module (commissions/module.ts:46) and the Najma pack (packages/tenant/packs/najma.ts, an insurer). But insurer defaults carry CBUAE insurer wording and the insurer workforce. The broker needs its own pack (packages/tenant/packs/*) and its own words, and should borrow only the ledger and commission pieces.
4. **Regulator word.** For the broker, regulator() should return the neutral word ("the regulator") or nothing, never "the Central Bank" and never an authority name (BROKER.md: no authority names).
5. **Zarqan demo data stays for the bank.** The data in demo/data, entities and helpdesk seeds stays byte-identical for the bank. The broker reads its own set (F0b). Nothing in this list should be edited in place for the broker.

## 6. Wording to use instead (summary)

| Bank wording today | Broker wording | Where |
|---|---|---|
| Zarqan Demo Bank (company name, letterhead) | The tenant company name, "Demo" in the name (for example, following the Najma pattern) | demo/data/entities-group.ts, helpdesk/seed.ts |
| the Central Bank, CBUAE | the regulator (neutral) or remove | tenant/say.ts, intel/*, nav/areas/*, i18n/en/swIntelGov.ts |
| teller | account handler (an employee seat) | shifts/OpenShifts.tsx:183, desk/midday/seed.ts:17, postings/skills.ts:33, crm/seats.ts:20 |
| relationship manager | producer | recruiting/ats/words-en.ts:69, demo/data/recruiting-cv.ts, talentx/devplan/seed.ts:87, nav/areas/pay-variable.ts:40 |
| treasury (process map project) | claims or renewals process map | projects/seed.ts:16-140, billing/seed.ts:28, demo-connectors/tracker.ts |
| savings deposit, Deposit set-up and advisory | policy set-up and advice; premium instalment | crm/seed.ts:121, crm/seed.ts:174, demo-connectors/sales.ts:56 |
| Digital banking support, Online banking is down | motor and medical sales support | helpdesk/seed.ts:45, :90 |
| Branch card printer fault, Al Ain | badge printer fault, Dubai branch (fictional) | helpdesk/seed.ts:104-105 |
| Retail and branches (budget line) | Branches and sales | budgets/seed.ts:28-31 |
| ATM | remove | (none found in src) |
| bank details (staff) | keep: generic | i18n and payroll screens |
| the payroll bank, {bank} | keep: tenant word payrollBank() | payrun, intel/pay/wps, recon |
| branch, loan, branch pay | keep: generic multi-site and payroll words | shifts, loanask, pay |

## 7. Figures check

No live literal of 933,730.94, 908,430.94, 938,680.94, 25,300.00, 19,669.06 or 191,702.27 in apps/web/src. Each occurrence is a comment or example (seven, listed in section 2). The figures are computed from the Zarqan seed, so the broker needs no change to them and must not reuse that seed.

## 8. Open items for the controller

- Decision 5.1 (default tenant and goldens) needs the owner. Nothing in this audit changed the default.
- The tenant pack for the broker does not exist; packages/tenant is outside apps/web/src and was not audited line by line beyond the points above.
- Comment and identifier lines (about 1,040 in total) are not listed one by one; section 4 gives their count per module.
- Counts are text-match counts from one grep pass. They are a reliable floor for the scope, not a proof that no bank word is built at run time (for example, from a key). The check to finish this is the broker link walk (phase 3).

## 9. Every visible hit (generated)

Grouped by module, most visible first. "yes: i18n text" is text from a language file. "yes, if rendered" is a string or JSX text in a component or seed; it shows only where the component renders it. Class and action per row: see section 1 and the action rules below.

Action rules: a Demo data file (seed, demo, demo-data, demo-connectors) gets "replace with the broker data set (F0b)". A module listed in section 3 gets "OFF for broker". Otherwise the class decides: REGULATOR removed, BANK-ONLY-TERM removed or reworded, ZARQAN read from the tenant, PAYROLL-BANK and EMPLOYEE-BANK kept, LOAN and BRANCH kept, BANK-RECON-FEED kept generic, BANK-OTHER reviewed.

| # | file:line | user sees it | string (trimmed) | class | broker wording or action |
|---|---|---|---|---|---|
| | **shifts** | | | | |
| 1 | `shifts/route.ts:12` | yes, if rendered | ["pay", "Branch pay"], ["reports", "Reports"]] as const; | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 2 | `shifts/BranchPay.tsx:199` | yes, if rendered | "consolidation of branch pay.", "branch-pay", "all", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 3 | `shifts/BranchPay.tsx:200` | yes, if rendered | "Branch pay"), "Consolidation taken back.")}>{t( | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 4 | `shifts/BranchPay.tsx:220` | yes, if rendered | "branch pay into the company run.", "branch-pay", "all", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 5 | `shifts/BranchPay.tsx:221` | yes, if rendered | "Branch pay"), "Branch pay consolidated.")}> | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 6 | `shifts/Patterns.tsx:73` | yes, if rendered | const [target, setTarget] = useState(`g\|${p.where.branchId}\|teller`); | BANK-ONLY-TERM | Remove for broker; reword (producer, account handler, policy set-up, claims) |
| 7 | `shifts/PayParts.tsx:86` | yes, if rendered | to: until, note: "Loan of staff.", by: me, on: d.shifts.asOf }) }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 8 | `shifts/PayParts.tsx:88` | yes, if rendered | `${d.shifts.branch(to).name} from ${from} to ${until}. Cost is ` + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 9 | `shifts/PayParts.tsx:89` | yes, if rendered | "split by working days.", "branch-pay", "loans", "Loans of staff"), | LOAN | Keep: staff loan is a generic payroll deduction |
| 10 | `shifts/PayParts.tsx:90` | yes, if rendered | "Loan recorded. The cost is split by days."); | LOAN | Keep: staff loan is a generic payroll deduction |
| 11 | `shifts/PayParts.tsx:131` | yes, if rendered | "pay.loan-removed", "{who} removed a loan of " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 12 | `shifts/PayParts.tsx:133` | yes, if rendered | "Loans of staff"), "Loan removed.")}>{t( | LOAN | Keep: staff loan is a generic payroll deduction |
| 13 | `shifts/ops.ts:79` | yes, if rendered | `${d.shifts.branch(branchId).name}, week of ` + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 14 | `shifts/docs.ts:32` | yes, if rendered | title: `Roster, ${d.shifts.branch(branchId).name}`, | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 15 | `shifts/docs.ts:44` | yes, if rendered | return { kind: "report", title: "Pay run by branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 16 | `shifts/docs.ts:70` | yes, if rendered | subtitle: "October 2026, loans of staff split by days. Budgets are " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 17 | `shifts/docs.ts:77` | yes, if rendered | return { kind: "report", title: "Overtime and premiums by branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 18 | `shifts/resolve.ts:25` | yes, if rendered | why: over ? "Paying more people than the branch wanted costs wages for " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 19 | `shifts/resolve.ts:27` | yes, if rendered | : "With fewer people than the branch asked for, customers wait and " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 20 | `shifts/Roster.tsx:73` | yes, if rendered | `for ${d.shifts.branch(branchId).name}.`, branchId, monday), | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 21 | `shifts/Roster.tsx:116` | yes, if rendered | t("swShifts.roExtraTitle"), `${d.shifts.branch(branchId).name}, ` + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 22 | `i18n/en/swShifts.ts:4` | yes: i18n text | bpTitle: "Branch pay", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 23 | `i18n/en/swShifts.ts:6` | yes: i18n text | "October's pay run seen branch by branch. It is the same run: nothing is " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 24 | `i18n/en/swShifts.ts:10` | yes: i18n text | bpCalCaption: "Planned pay dates and each branch's sign off", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 25 | `i18n/en/swShifts.ts:14` | yes: i18n text | bpStepBranch: "Branch managers sign off", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 26 | `i18n/en/swShifts.ts:21` | yes: i18n text | "Planned dates are samples, not legal deadlines. Branch managers sign " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 27 | `i18n/en/swShifts.ts:23` | yes: i18n text | bpRunHead: "Pay run by branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 28 | `i18n/en/swShifts.ts:24` | yes: i18n text | bpRunAria: "Pay run by branch, scrolls sideways", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 29 | `i18n/en/swShifts.ts:25` | yes: i18n text | bpColBranch: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 30 | `i18n/en/swShifts.ts:40` | yes: i18n text | bpConHead: "Consolidate the branches", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 31 | `i18n/en/swShifts.ts:43` | yes: i18n text | "Consolidated by {name} on {date}. It went ahead with a branch not " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 32 | `i18n/en/swShifts.ts:46` | yes: i18n text | "HR consolidates when every branch has signed off. If a branch has not, " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 33 | `i18n/en/swShifts.ts:53` | yes: i18n text | "Each hour of each day against the minimum and most people the branch " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 34 | `i18n/en/swShifts.ts:134` | yes: i18n text | osNoneBranch: "None for this branch.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 35 | `i18n/en/swShifts.ts:139` | yes: i18n text | ptGroup: "{branch}, {role} group", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 36 | `i18n/en/swShifts.ts:150` | yes: i18n text | "To one person or a group (everyone with the same role at a branch). The " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 37 | `i18n/en/swShifts.ts:186` | yes: i18n text | "HR and branch managers change patterns, Ramadan dates and settings.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 38 | `i18n/en/swShifts.ts:188` | yes: i18n text | ppSplitHead: "The {file}, by branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 39 | `i18n/en/swShifts.ts:190` | yes: i18n text | "One file goes to {bank}. Here is who is in it, under the branch they " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 40 | `i18n/en/swShifts.ts:191` | yes: i18n text | "belong to. The branch totals add up to the file total, and the people " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 41 | `i18n/en/swShifts.ts:199` | yes: i18n text | ppLoansHead: "Loans and transfers of staff", | LOAN | Keep: staff loan is a generic payroll deduction |
| 42 | `i18n/en/swShifts.ts:201` | yes: i18n text | "A person lent to another branch is still paid by their home branch; the " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 43 | `i18n/en/swShifts.ts:203` | yes: i18n text | ppLoansCaption: "Labour cost by branch, October, with loans split by days", | LOAN | Keep: staff loan is a generic payroll deduction |
| 44 | `i18n/en/swShifts.ts:204` | yes: i18n text | ppColBranch: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 45 | `i18n/en/swShifts.ts:216` | yes: i18n text | ppRecord: "Record the loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 46 | `i18n/en/swShifts.ts:218` | yes: i18n text | rpTitle: "Branch reports", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 47 | `i18n/en/swShifts.ts:220` | yes: i18n text | "Labour cost against budget, overtime by branch, and coverage against " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 48 | `i18n/en/swShifts.ts:225` | yes: i18n text | "October, with loans of staff split by days. Budgets are samples set by " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 49 | `i18n/en/swShifts.ts:227` | yes: i18n text | rpColBranch: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 50 | `i18n/en/swShifts.ts:232` | yes: i18n text | rpOtTitle: "Overtime and premiums by branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 51 | `i18n/en/swShifts.ts:250` | yes: i18n text | rpChgNote: "Net pay by branch. The branch changes add up to the company's.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 52 | `i18n/en/swShifts.ts:301` | yes: i18n text | rtLoan: "a loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 53 | `i18n/en/swShifts.ts:302` | yes: i18n text | rtSame: "same branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 54 | `i18n/en/swShifts.ts:315` | yes: i18n text | sfNoAccess: "The branch manager or HR changes the roster.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 55 | `i18n/en/swShifts.ts:325` | yes: i18n text | sgModeSame: "Same branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 56 | `i18n/en/swShifts.ts:326` | yes: i18n text | sgModeLoan: "A loan from another branch", | LOAN | Keep: staff loan is a generic payroll deduction |
| 57 | `i18n/en/swShifts.ts:343` | yes: i18n text | paBranchAria: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 58 | `i18n/en/swShifts.ts:355` | yes: i18n text | paAt: ", at {branch}", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 59 | `i18n/en/swShifts.ts:360` | yes: i18n text | paTabPay: "Branch pay", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 60 | `i18n/ar/swShifts.ts:140` | yes: i18n text | ptGroup: "{branch}، مجموعة {role}", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 61 | `i18n/ar/swShifts.ts:190` | yes: i18n text | "يُرسل ملف واحد إلى {bank}. هنا من يشمله الملف، تحت الفرع التابع له. " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 62 | `i18n/ar/swShifts.ts:362` | yes: i18n text | paAt: "، في {branch}", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **demo** | | | | |
| 63 | `demo/recon-state.ts:65` | yes, if rendered | label: "Debits that say ACCOUNT MAINTENANCE FEE are bank charges", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 64 | `demo/audit-actions.ts:42` | yes, if rendered | `${who} saved a bank account for ${nameOf(a.employeeId)}.`); | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 65 | `demo/audit-actions.ts:45` | yes, if rendered | `${who} cleared the bank account for ${nameOf(a.employeeId)}.`); | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 66 | `demo/audit-actions.ts:461` | yes, if rendered | const PAY_WORD: Record<string, string> = { loan: "a loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 67 | `demo/data/run-rules.ts:55` | yes, if rendered | loanConsentRequired: ["A loan is deducted only with the employee's " + | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 68 | `demo/data/run-rules.ts:60` | yes, if rendered | deductionOrder: ["Deductions are taken in a set order; a loan comes " + | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 69 | `demo/data/sso-demo.ts:5` | yes, if rendered | export const SSO_DEMO_ISSUER = "https://login.zarqan-demo.example"; | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 70 | `demo/data/recruiting-cv.ts:12` | yes, if rendered | "relationship-manager": ["corporate banking", "credit", "client book", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 71 | `demo/data/recruiting-cv.ts:38` | yes, if rendered | "Relationship manager with 9 years in corporate banking.", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 72 | `demo/data/recruiting-cv.ts:46` | yes, if rendered | "7 years in corporate banking, 3 yrs as team lead.", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 73 | `demo/data/recruiting-cv.ts:59` | yes, if rendered | "Corporate banking officer, 5 years. Credit, client book, CRM,", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 74 | `demo/data/recruiting-cv.ts:90` | yes, if rendered | "Corporate banking, 9 years. Client book, trade finance, credit,", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 75 | `demo/data/recruiting-cv.ts:105` | yes, if rendered | { id: "sample-rm", label: "Sample: relationship manager", text: [ | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 76 | `demo/data/recruiting-cv.ts:109` | yes, if rendered | "Corporate banking relationship manager, 11 years.", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 77 | `demo/data/run-detail.ts:110` | yes, if rendered | out.push(loanTaken(prev) === 0n ? "Loan repayments started" | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 78 | `demo/data/run-detail.ts:111` | yes, if rendered | : "Loan repayment changed"); | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 79 | `demo/data/people-explain.ts:115` | yes, if rendered | ? "A loan is taken from pay only with the employee's consent." : null, | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 80 | `demo/data/people-explain.ts:116` | yes, if rendered | deductionOrder: () => "Deductions are taken in a set order, loans last.", | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 81 | `demo/data/entities-group.ts:27` | yes, if rendered | { id: MAIN_ENTITY, name: bi("Zarqan Demo Bank", "بنك زرقان التجريبي"), | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 82 | `demo/data/entities-group.ts:31` | yes, if rendered | wpsEstablishment: "0000001000001", bank: "Zarqan Demo Bank", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 83 | `demo/data/entities-group.ts:32` | yes, if rendered | letterhead: { line1: bi("Zarqan Demo Bank", "بنك زرقان التجريبي"), | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 84 | `demo/data/entities-group.ts:34` | yes, if rendered | phone: "+971 4 000 0001", email: "hr@zarqan.example", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 85 | `demo/data/entities-group.ts:37` | yes, if rendered | cc("BNK-COR", "Corporate banking", "الخدمات المصرفية للشركات")] }, | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 86 | `demo/data/entities-group.ts:39` | yes, if rendered | name: bi("Zarqan Digital Services FZ-LLC", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 87 | `demo/data/entities-group.ts:44` | yes, if rendered | wpsEstablishment: "0000002000417", bank: "Zarqan Demo Bank", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 88 | `demo/data/entities-group.ts:45` | yes, if rendered | letterhead: { line1: bi("Zarqan Digital Services FZ-LLC", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 89 | `demo/data/entities-group.ts:48` | yes, if rendered | phone: "+971 4 000 0417", email: "people@digital.zarqan.example", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 90 | `demo/data/entities-group.ts:53` | yes, if rendered | name: bi("Zarqan Gulf Services LLC", "زرقان لخدمات الخليج ذ.م.م"), | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 91 | `demo/data/entities-group.ts:57` | yes, if rendered | wpsEstablishment: "0000003000582", bank: "Zarqan Demo Bank", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 92 | `demo/data/entities-group.ts:58` | yes, if rendered | letterhead: { line1: bi("Zarqan Gulf Services LLC", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 93 | `demo/data/entities-group.ts:60` | yes, if rendered | line2: bi("Riyadh branch office", "مكتب فرع الرياض"), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 94 | `demo/data/entities-group.ts:61` | yes, if rendered | phone: "+966 11 000 0582", email: "people@gulf.zarqan.example", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 95 | `demo/data/entities-group.ts:66` | yes, if rendered | name: bi("Zarqan Technology Services Pvt Ltd", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 96 | `demo/data/entities-group.ts:72` | yes, if rendered | wpsEstablishment: "0000004000091", bank: "Zarqan Demo Bank", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 97 | `demo/data/entities-group.ts:73` | yes, if rendered | letterhead: { line1: bi("Zarqan Technology Services Pvt Ltd", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 98 | `demo/data/entities-group.ts:76` | yes, if rendered | phone: "+91 20 0000 0091", email: "people@tech.zarqan.example", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 99 | `demo/data/entities-group.ts:170` | yes, if rendered | { code: "1095", name: bi("Bank settlement control", "حساب تسوية البنك"), | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 100 | `demo/data/run-explain.ts:39` | yes, if rendered | const LOAN = "Loan record"; | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 101 | `demo/data/run-explain.ts:235` | yes, if rendered | return { ...base(c, `loan:${e.id}`, "Loan deduction, capped", | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 102 | `demo/data/run-explain.ts:237` | yes, if rendered | summary: `${first}'s loan instalment is more than the deduction ` + | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 103 | `demo/data/run-explain.ts:245` | yes, if rendered | { label: "Loan instalment", value: money(d.requested), from: LOAN }, | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 104 | `demo/data/run-explain.ts:246` | yes, if rendered | { label: "Loan balance before", value: money(fils(before)), | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 105 | `demo/data/run-explain.ts:260` | yes, if rendered | { text: "Loan balance after this month.", value: money(fils(after)) }, | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 106 | `demo/data/run-explain.ts:267` | yes, if rendered | loan: "Loan repayment" }; | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 107 | `demo/data/run-explain.ts:300` | yes, if rendered | steps.push({ text: `Held out of the ${salaryFile()} until the bank ` + | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 108 | `demo/data/pay.ts:242` | yes, if rendered | explainId: l.employeeId === loanCut?.id ? `loan:${l.employeeId}` | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 109 | `demo/data/run-figures.ts:64` | yes, if rendered | summary: "Everything taken from pay this month (unpaid leave, loan " + | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 110 | `demo/data/run-figures.ts:80` | yes, if rendered | summary: "Net pay of the people with no valid bank account yet. It " + | EMPLOYEE-BANK | Demo data: replace with the broker data set (F0b); no bank wording |
| 111 | `demo/data/run-figures.ts:90` | yes, if rendered | summary: "Net pay of everyone with a valid bank account, person by " + | EMPLOYEE-BANK | Demo data: replace with the broker data set (F0b); no bank wording |
| 112 | `demo/pro-audit.ts:108` | yes, if rendered | ? "cheque, with a copy attached" : "bank transfer"}.`, "pay"); | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 113 | `demo/recon-audit.ts:17` | yes, if rendered | kind: "reconciliation", id: period, label: "Bank reconciliation, " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 114 | `demo/recon-audit.ts:22` | yes, if rendered | sub(a.period), `${who} loaded the bank statement for ` + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 115 | `demo/recon-audit.ts:25` | yes, if rendered | sub(a.period), `${who} took back the bank statement for ` + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 116 | `demo/recon-audit.ts:47` | yes, if rendered | label: "Bank reconciliation rules" }, | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 117 | `demo/recon-audit.ts:51` | yes, if rendered | label: "Bank reconciliation rules" }, | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 118 | `demo/recon-audit.ts:54` | yes, if rendered | sub(a.period), `${who} sent the ${month(a.period)} bank ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 119 | `demo/recon-audit.ts:57` | yes, if rendered | sub(a.period), `${who} took back the ${month(a.period)} bank ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 120 | `demo/recon-audit.ts:60` | yes, if rendered | sub(a.period), `${who} signed off the ${month(a.period)} bank ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 121 | `demo/recon-audit.ts:64` | yes, if rendered | `${month(a.period)} bank reconciliation.`); | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| | **intel** | | | | |
| 122 | `intel/pay/settings.ts:47` | yes, if rendered | wpsEvidence: "Bank: excluded under Resolution 340 of 2026, Art 4(10). " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 123 | `intel/pay/wps/Wps.tsx:59` | yes, if rendered | ? `${t("swIntelPay.wpsNoteNo", { bank: payrollBank() })} ` | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 124 | `intel/pay/wps/model.ts:57` | yes, if rendered | title: wps ? "Salary file check (WPS)" : "Bank file check", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 125 | `intel/pay/wps/model.ts:58` | yes, if rendered | file: wps ? "salary file" : "bank file", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 126 | `intel/pay/audit.ts:41` | yes, if rendered | case "wps-note": return line("wps-note", "Bank rule note", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 127 | `intel/pay/audit.ts:42` | yes, if rendered | "entered a bank rule note with its source."); | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 128 | `intel/workforce/emirati.ts:109` | yes, if rendered | export const CBUAE_6_2025 = "For banks and insurers the CBUAE's " + | REGULATOR | Module OFF for broker (bank-only by nature) |
| 129 | `intel/workforce/explain.ts:76` | yes, if rendered | "for this company. No fine or contribution is computed for a bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 130 | `intel/workforce/modules.ts:44` | yes, if rendered | gate: "Targets as read (CBUAE release 22 April 2026); the fine is a " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 131 | `intel/workforce/rules.ts:78` | yes, if rendered | "CBUAE Fitness and Propriety Regulation C 4/2024, Article 10.4"), | REGULATOR | Module OFF for broker (bank-only by nature) |
| 132 | `intel/workforce/whatif.ts:353` | yes, if rendered | citation: "CBUAE Fitness and Propriety Regulation C 4/2024", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 133 | `intel/workforce/whatif.ts:358` | yes, if rendered | out.push(item("fp.4.11", "CBUAE non-objection obtained before the " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 134 | `intel/workforce/whatif.ts:363` | yes, if rendered | "4.12 applies, with immediate notice to the CBUAE", "info")); | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 135 | `intel/workforce/whatif.ts:373` | yes, if rendered | "for the CBUAE on request (Art 10.5)", ev.exitInterviewBooked | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 136 | `intel/workforce/types.ts:36` | yes, if rendered | targetSource: "CBUAE release of 22 April 2026: banking 45% by end " + | REGULATOR | Module OFF for broker (bank-only by nature) |
| 137 | `intel/workforce/types.ts:41` | yes, if rendered | targetSource: "CBUAE release of 22 April 2026: insurance companies " + | REGULATOR | Module OFF for broker (bank-only by nature) |
| 138 | `intel/people/modules.ts:79` | yes, if rendered | job: "Steps the Central Bank text asks for when an authorised " + | REGULATOR | Module OFF for broker (bank-only by nature) |
| 139 | `intel/people/state.ts:249` | yes, if rendered | return refuse(s, "Record the Central Bank non-objection first."); | REGULATOR | Module OFF for broker (bank-only by nature) |
| 140 | `intel/people/docs.ts:36` | yes, if rendered | "Bank on request, as we read Art 10.5 of the Fit and Proper " + | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 141 | `i18n/en/swIntelOps.ts:406` | yes: i18n text | setSectorBank: "Bank", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 142 | `i18n/en/swIntelGov.ts:241` | yes: i18n text | "stays in the pay run's bank details fix.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 143 | `i18n/en/swIntelGov.ts:243` | yes: i18n text | "cannot receive money. Correct it in the pay run's bank details fix.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 144 | `i18n/en/swIntelGov.ts:361` | yes: i18n text | dbCostAuth: "{n} of these are authorised individuals: the CBUAE " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 145 | `i18n/en/swIntelGov.ts:384` | yes: i18n text | emCbuae: "CBUAE sector target", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 146 | `i18n/en/swIntelGov.ts:482` | yes: i18n text | wsUseBank: "Use the bank defaults", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 147 | `i18n/en/swIntelGov.ts:501` | yes: i18n text | wsCbuae: "CBUAE sector target (banks and insurers)", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 148 | `i18n/en/swIntelGov.ts:510` | yes: i18n text | "(CBUAE Fitness and Propriety). Residual risk: which roles count " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 149 | `i18n/en/swIntelGov.ts:521` | yes: i18n text | wiEvCbuae: "The CBUAE has been notified", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 150 | `i18n/en/swIntelGov.ts:548` | yes: i18n text | wiRef: "CBUAE non-objection reference", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 151 | `i18n/en/swIntelGov.ts:552` | yes: i18n text | wiNoDate: "The end date cannot be confirmed until the CBUAE " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 152 | `i18n/en/swIntelPay.ts:15` | yes: i18n text | "Problems in the salary file before it goes to the bank, with a " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 153 | `i18n/en/swIntelPay.ts:35` | yes: i18n text | pageWps: "File check before the bank", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 154 | `i18n/en/swIntelPay.ts:65` | yes: i18n text | "bank connector; an escrow run by this product would need a licence, " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 155 | `i18n/en/swIntelPay.ts:75` | yes: i18n text | "Banks are excluded under Ministerial Resolution 340 of 2026, Art " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 156 | `i18n/en/swIntelPay.ts:306` | yes: i18n text | "sign-off and a bank connector, and this product never holds or moves " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 157 | `i18n/en/swIntelPay.ts:315` | yes: i18n text | liabSignedWaiting: "Signed off; waiting for a bank connector (not set up)", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 158 | `i18n/en/swIntelPay.ts:461` | yes: i18n text | "Problems in the {file} before it goes to {bank}, each with a proposed " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 159 | `i18n/en/swIntelPay.ts:465` | yes: i18n text | "a check of {bank} file only.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 160 | `i18n/en/swIntelPay.ts:482` | yes: i18n text | one: "{count} of your bank notes also apply.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 161 | `i18n/en/swIntelPay.ts:483` | yes: i18n text | other: "{count} of your bank notes also apply.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 162 | `i18n/en/swIntelPay.ts:486` | yes: i18n text | wpsBankCodes: "The bank-code table held here is partial and old.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 163 | `i18n/en/swIntelPay.ts:502` | yes: i18n text | wpsNotesTitle: "Bank rule notes", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 164 | `i18n/en/swIntelPay.ts:504` | yes: i18n text | "Format notes a person entered from {bank}'s own guide. A note with no " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 165 | `i18n/en/swIntelPay.ts:510` | yes: i18n text | wpsIbanDigits: "IBAN bank digits", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 166 | `i18n/en/swIntelPay.ts:512` | yes: i18n text | wpsBank: "Bank", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 167 | `i18n/en/swIntelPay.ts:513` | yes: i18n text | wpsChooseBank: "Choose a bank", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 168 | `i18n/en/swIntelPay.ts:514` | yes: i18n text | wpsSource: "Source (the bank's document and date)", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 169 | `i18n/en/swIntelPay.ts:517` | yes: i18n text | wpsIbanEqual: "IBAN bank digits equal", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 170 | `i18n/ar/swIntelGov.ts:353` | yes: i18n text | "المصرف المركزي (CBUAE).", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 171 | `i18n/ar/swIntelGov.ts:375` | yes: i18n text | emCbuae: "هدف القطاع لدى CBUAE", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 172 | `i18n/ar/swIntelGov.ts:486` | yes: i18n text | wsCbuae: "هدف القطاع لدى CBUAE (البنوك وشركات التأمين)", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 173 | `i18n/ar/swIntelGov.ts:495` | yes: i18n text | "والملاءمة لدى CBUAE). المخاطر المتبقية: تحديد الأدوار المشمولة " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 174 | `i18n/ar/swIntelGov.ts:506` | yes: i18n text | wiEvCbuae: "تم إبلاغ CBUAE", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 175 | `i18n/ar/swIntelGov.ts:533` | yes: i18n text | wiRef: "مرجع عدم الممانعة من CBUAE", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 176 | `i18n/ar/swIntelGov.ts:538` | yes: i18n text | "من CBUAE.", | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 177 | `i18n/ar/swIntelPay.ts:451` | yes: i18n text | "مشكلات {file} قبل إرساله إلى {bank}، لكل منها حل مقترح تختاره، ثم " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 178 | `i18n/ar/swIntelPay.ts:454` | yes: i18n text | "لا ينطبق نظام الأجور الحكومي على هذه الشركة، لذا هذا فحص لملف {bank} " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 179 | `i18n/ar/swIntelPay.ts:496` | yes: i18n text | "ملاحظات صيغة أدخلها شخص من دليل {bank} نفسه. الملاحظة التي لا فحص لها " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **nav** | | | | |
| 180 | `nav/seats.ts:70` | yes, if rendered | job: "Pays claims, reconciles the bank, posts and exports the journal, " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 181 | `nav/seats.ts:108` | yes, if rendered | data: ["expense claims", "bank statement and its matches", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 182 | `nav/seats.ts:110` | yes, if rendered | "loans, fines and charges owed by staff", "provision totals", | LOAN | Keep: staff loan is a generic payroll deduction |
| 183 | `nav/seats.ts:116` | yes, if rendered | job: "Prepares claims, reconciliation and loan lines for the finance " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 184 | `nav/seats.ts:137` | yes, if rendered | data: ["expense claims", "bank statement and its matches", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 185 | `nav/seats.ts:138` | yes, if rendered | "loans, fines and charges owed by staff", "ledger journal"], | LOAN | Keep: staff loan is a generic payroll deduction |
| 186 | `nav/seats.ts:196` | yes, if rendered | { id: "branch_manager", label: label("Branch manager", "مدير الفرع"), | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 187 | `nav/seats.ts:197` | yes, if rendered | job: "Runs a branch: coverage, rosters, attendance corrections and " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 188 | `nav/seats.ts:200` | yes, if rendered | data: ["the branch team, their attendance and rosters", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 189 | `nav/areas/home-me.ts:35` | yes, if rendered | "profile details email bank account"), | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 190 | `nav/areas/intel-pay.ts:27` | yes, if rendered | keywords: "salary file bank file wps sif pre-flight check iban " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 191 | `nav/areas/intel-pay.ts:28` | yes, if rendered | "routing amount fix proposal re-check bank rules" }, | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 192 | `nav/areas/intel-pay.ts:34` | yes, if rendered | "retainer bank fee duplicate price jump leaver" }, | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 193 | `nav/areas/core.ts:62` | yes, if rendered | keywords: "wps sif bank file" }, | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 194 | `nav/areas/people-papers.ts:31` | yes, if rendered | keywords: "queue requests raise bank details air ticket profile change" }, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 195 | `nav/areas/recon.ts:15` | yes, if rendered | label: { en: "Bank reconciliation", ar: "مطابقة الحساب البنكي" }, | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 196 | `nav/areas/recon.ts:17` | yes, if rendered | keywords: "bank reconciliation statement match exceptions returned " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 197 | `nav/areas/recon.ts:18` | yes, if rendered | "credit duplicate bank charge sign off wps confirmation" }, | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 198 | `nav/areas/recon.ts:20` | yes, if rendered | label: { en: "Bank reconciliation statement", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 199 | `nav/areas/recon.ts:23` | yes, if rendered | keywords: "bank reconciliation statement pdf csv payroll against bank" }, | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 200 | `nav/areas/recon.ts:27` | yes, if rendered | "reports.recon": "Did the bank pay what the payroll said, and what is " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 201 | `nav/areas/second-step.ts:13` | yes, if rendered | keywords: "second step code mfa confirm identity sign off bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 202 | `nav/areas/wps-route.ts:14` | yes, if rendered | keywords: "wps route required excluded not confirmed sif bank " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 203 | `nav/areas/intel.ts:39` | yes, if rendered | keywords: "step up approval iban change bank account bonus off cycle " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 204 | `nav/areas/intel.ts:60` | yes, if rendered | "legislation fta central bank sign off suggested" }, | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 205 | `nav/areas/asks.ts:21` | yes, if rendered | keywords: "request letter salary certificate bank letter visa " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 206 | `nav/areas/people-moves.ts:45` | yes, if rendered | keywords: "transfers re-joins move branch department rejoin " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 207 | `nav/areas/pay-variable.ts:40` | yes, if rendered | "clawback relationship manager" }, | BANK-ONLY-TERM | Remove for broker; reword (producer, account handler, policy set-up, claims) |
| 208 | `nav/areas/sweep-pay.ts:40` | yes, if rendered | label: { en: "Loans report", ar: "تقرير القروض" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 209 | `nav/areas/sweep-pay.ts:42` | yes, if rendered | keywords: "X11 loans advances owed balance instalment" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 210 | `nav/areas/sweep-pay.ts:69` | yes, if rendered | keywords: "S33 email in inbox letters bank letter medical certificate" }, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 211 | `nav/areas/verify.ts:13` | yes, if rendered | keywords: "P34 verify letter code salary certificate noc check bank" }, | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 212 | `nav/areas/verify.ts:17` | yes, if rendered | keywords: "P34 check verify letter code reference bank landlord" }, | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 213 | `nav/areas/people-team.ts:29` | yes, if rendered | ["team", "sites"], "P07 staff across the group branches locations " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 214 | `nav/areas/pay.ts:67` | yes, if rendered | keywords: "deductions ledger loan repayment taken from pay" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 215 | `nav/areas/pay.ts:69` | yes, if rendered | label: { en: "Loans and advances", ar: "القروض والسلف" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 216 | `nav/areas/pay.ts:72` | yes, if rendered | keywords: "loan advance instalment repay balance" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 217 | `nav/areas/pay.ts:83` | yes, if rendered | keywords: "pay group payday branches head office" }, | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 218 | `nav/areas/payroll-extras.ts:25` | yes, if rendered | keywords: "R12 bank advice payment list salary file print" }, | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 219 | `nav/areas/security-review.ts:14` | yes, if rendered | keywords: "SEC-020 security review bank questionnaire requirements " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 220 | `nav/areas/setup-rules.ts:35` | yes, if rendered | "ST", ["deductions"], "deduction limit loan fine cap half wage"), | LOAN | Keep: staff loan is a generic payroll deduction |
| 221 | `nav/areas/setup-rules.ts:39` | yes, if rendered | "ST", ["wps"], "wps bank file salary file sif iban routing"), | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 222 | `nav/areas/checks.ts:15` | yes, if rendered | "payee overtime bank details salary change rules" }, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 223 | `nav/areas/intel-workforce.ts:39` | yes, if rendered | "nafis mohre cbuae banks insurers sector 45 30" }, | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 224 | `nav/areas/intel-people.ts:20` | yes, if rendered | keywords: "regulated exit authorised individual central bank " + | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| 225 | `nav/areas/shifts.ts:16` | yes, if rendered | label: { en: "Shifts and branches", ar: "المناوبات والفروع" }, | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 226 | `nav/areas/shifts.ts:19` | yes, if rendered | keywords: "shifts roster rota branch coverage gaps open shifts swap " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 227 | `nav/areas/shifts.ts:28` | yes, if rendered | label: { en: "Branch pay", ar: "رواتب الفروع" }, status: "live", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 228 | `nav/areas/shifts.ts:30` | yes, if rendered | keywords: "branch pay run cost centre sign off consolidate salary " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 229 | `nav/areas/shifts.ts:31` | yes, if rendered | "file split loan transfer staff" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 230 | `nav/areas/shifts.ts:33` | yes, if rendered | label: { en: "Branch reports", ar: "تقارير الفروع" }, status: "live", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 231 | `nav/areas/shifts.ts:36` | yes, if rendered | keywords: "branch reports labour cost budget overtime coverage cost " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 232 | `nav/areas/shifts.ts:41` | yes, if rendered | "reports.branches": "What does each branch cost against its budget, " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **recon** | | | | |
| 233 | `recon/words.ts:17` | yes, if rendered | "ret.title": "Lines {bank} returned", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 234 | `recon/words.ts:18` | yes, if rendered | "ret.sub": "Credits {bank} gave back, so the person has not been " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 235 | `recon/words.ts:19` | yes, if rendered | "paid. This is a sample list for the demo: there is no live bank feed.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 236 | `recon/words.ts:20` | yes, if rendered | "ret.none": "{Bank} returned no lines for {month}.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 237 | `recon/words.ts:32` | yes, if rendered | "tie.held": "Less pay held out of the {file}, no bank account yet " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 238 | `recon/words.ts:40` | yes, if rendered | "is paid once the bank account is entered, so it is not expected " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 239 | `recon/words.ts:42` | yes, if rendered | "tie.bankTitle": "From Payroll expected to what {bank} shows", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 240 | `recon/words.ts:43` | yes, if rendered | "tie.bank": "Less what {bank} shows", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 241 | `recon/words.ts:52` | yes, if rendered | "difference to what {bank} shows is set out here, line by line.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 242 | `recon/ExceptionPage.tsx:137` | yes, if rendered | "Bank reconciliation: payment not confirmed", ...who } }))}> | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 243 | `recon/ReconDownloads.tsx:39` | yes, if rendered | const name = `bank-reconciliation-${p.period}`; | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 244 | `recon/payLinkWords.ts:13` | yes, if rendered | "pl.lede": "Payment batches paid in Payables. Link one to a bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 245 | `recon/payLinkWords.ts:18` | yes, if rendered | "pl.noLine": "No open bank line carries this amount.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 246 | `recon/payLinkWords.ts:19` | yes, if rendered | "pl.pick": "Bank line for {ref}", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 247 | `recon/payLinkWords.ts:22` | yes, if rendered | "pl.linked": "Linked to a bank line", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 248 | `recon/payLinkWords.ts:25` | yes, if rendered | "pl.toastLinked": "{ref} linked to a bank line", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 249 | `recon/payLinkWords.ts:28` | yes, if rendered | "pl.openRecon": "Open Bank reconciliation", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 250 | `recon/payLinkWords.ts:29` | yes, if rendered | "pl.note": "Supplier payments are linked to the bank statement in " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 251 | `recon/payLinkWords.ts:30` | yes, if rendered | "Pay > Bank reconciliation.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 252 | `recon/doc.ts:48` | yes, if rendered | const HEAD = ["Date", "Bank statement", "Reference", "Amount", "Payroll", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 253 | `recon/doc.ts:63` | yes, if rendered | title: "Bank reconciliation statement", subtitle: i.label, | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 254 | `recon/doc.ts:72` | yes, if rendered | ["Bank shows", fils(t.bank)], | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 255 | `i18n/en/swRecon.ts:345` | yes: i18n text | excBankCharge: "Mark as a bank charge", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 256 | `i18n/en/swRecon.ts:348` | yes: i18n text | excMessageTo: "Message to {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 257 | `i18n/en/swRecon.ts:349` | yes: i18n text | excMessageSent: "Message sent to {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 258 | `i18n/en/swRecon.ts:350` | yes: i18n text | excSendTo: "Send to {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 259 | `i18n/en/swRecon.ts:358` | yes: i18n text | excBackLabel: "Bank reconciliation, {label}", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 260 | `i18n/en/swRecon.ts:370` | yes: i18n text | excBankLine: "Bank line", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 261 | `i18n/en/swRecon.ts:371` | yes: i18n text | excBankRef: "Bank reference", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 262 | `i18n/en/swRecon.ts:375` | yes: i18n text | excReissueNote: "Re-issuing uses the same bank details check as", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 263 | `i18n/en/swRecon.ts:395` | yes: i18n text | loadStatement: "Bank statement", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 264 | `i18n/en/swRecon.ts:399` | yes: i18n text | loadTitle: "Load bank statement", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 265 | `i18n/en/swRecon.ts:400` | yes: i18n text | loadLede: "Pick the statement file {bank} sent. This demo has no live " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 266 | `i18n/en/swRecon.ts:401` | yes: i18n text | "bank feed: the files below are demo files, and nothing is uploaded.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 267 | `i18n/en/swRecon.ts:408` | yes: i18n text | reconTitle: "Bank reconciliation", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 268 | `i18n/en/swRecon.ts:409` | yes: i18n text | reconLede: "What the payroll says should have been paid, against the bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 269 | `i18n/en/swRecon.ts:415` | yes: i18n text | stepNext: "Next: bank reconciliation", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 270 | `i18n/en/swRecon.ts:416` | yes: i18n text | stepCheck: "Check {bank} statement against what the {file} said.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 271 | `i18n/en/swRecon.ts:419` | yes: i18n text | rulesNone: "None yet. When you settle a recurring bank charge, tap \"and " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 272 | `i18n/en/swRecon.ts:429` | yes: i18n text | sumNotLoaded: "{bank} statement for {label} has not been loaded. Pick the " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 273 | `i18n/en/swRecon.ts:433` | yes: i18n text | sumBankShows: "Bank shows", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 274 | `i18n/ar/swRecon.ts:384` | yes: i18n text | excMessageTo: "رسالة إلى {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 275 | `i18n/ar/swRecon.ts:385` | yes: i18n text | excMessageSent: "أُرسلت الرسالة إلى {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 276 | `i18n/ar/swRecon.ts:386` | yes: i18n text | excSendTo: "إرسال إلى {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 277 | `i18n/ar/swRecon.ts:444` | yes: i18n text | loadLede: "اختر ملف الكشف الذي أرسله {bank}. لا يوجد في هذا العرض " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 278 | `i18n/ar/swRecon.ts:460` | yes: i18n text | stepCheck: "طابق كشف {bank} مع ما ورد في {file}.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 279 | `i18n/ar/swRecon.ts:477` | yes: i18n text | sumNotLoaded: "لم يُحمَّل كشف {bank} لشهر {label}. اختر ملف الكشف أدناه؛ " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **loanask** | | | | |
| 280 | `loanask/module.ts:33` | yes, if rendered | label: { en: "Loan request", ar: "طلب قرض" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 281 | `loanask/module.ts:36` | yes, if rendered | keywords: "loan staff loan borrow ask request gratuity limit " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 282 | `loanask/module.ts:39` | yes, if rendered | label: { en: "Loan requests", ar: "طلبات القروض" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 283 | `loanask/module.ts:46` | yes, if rendered | keywords: "loan requests portal gratuity limit chain sign off " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 284 | `loanask/words.ts:14` | yes, if rendered | "page.title": "Loan requests", | LOAN | Keep: staff loan is a generic payroll deduction |
| 285 | `loanask/words.ts:15` | yes, if rendered | "page.lede": "Ask for a staff loan. The most you may ask for comes " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 286 | `loanask/words.ts:19` | yes, if rendered | "page.ask": "Ask for a loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 287 | `loanask/words.ts:20` | yes, if rendered | "page.none": "No loan has been asked for from the portal yet.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 288 | `loanask/words.ts:21` | yes, if rendered | "page.back": "Back to loan requests", | LOAN | Keep: staff loan is a generic payroll deduction |
| 289 | `loanask/words.ts:22` | yes, if rendered | "page.missing": "There is no loan request with that number.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 290 | `loanask/words.ts:33` | yes, if rendered | "page.payNote": "Signing is done. Record the payment of the loan once " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 291 | `loanask/words.ts:41` | yes, if rendered | "page.loans": "Loans and advances", | LOAN | Keep: staff loan is a generic payroll deduction |
| 292 | `loanask/words.ts:64` | yes, if rendered | "form.title": "Ask for a loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 293 | `loanask/words.ts:88` | yes, if rendered | "why.open-one": "You already have a loan request open.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 294 | `loanask/words.ts:89` | yes, if rendered | "why.open-loan": "You are repaying a loan or an advance; ask again once " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 295 | `loanask/words.ts:109` | yes, if rendered | "lim.noPolicy": "the company has set no loan limit", | LOAN | Keep: staff loan is a generic payroll deduction |
| 296 | `loanask/words.ts:110` | yes, if rendered | "x.title": "Your loan limit", "x.summary": "The company's policy " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 297 | `loanask/words.ts:116` | yes, if rendered | "part off.", "x.scope": "This company's own loan policy", | LOAN | Keep: staff loan is a generic payroll deduction |
| 298 | `loanask/words.ts:118` | yes, if rendered | "pol.title": "This company's loan limits", | LOAN | Keep: staff loan is a generic payroll deduction |
| 299 | `loanask/words.ts:125` | yes, if rendered | "pol.loan": "A person repaying a loan or an advance waits until it is " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 300 | `loanask/words.ts:136` | yes, if rendered | "task.check": "Check loan request {id}", | LOAN | Keep: staff loan is a generic payroll deduction |
| 301 | `loanask/words.ts:137` | yes, if rendered | "task.sign": "Sign off loan request {id}", | LOAN | Keep: staff loan is a generic payroll deduction |
| 302 | `loanask/words.ts:138` | yes, if rendered | "task.pay": "Record the payment of loan {id}", | LOAN | Keep: staff loan is a generic payroll deduction |
| 303 | `loanask/words.ts:139` | yes, if rendered | "task.detail": "A loan asked for from the portal.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 304 | `loanask/words.ts:140` | yes, if rendered | "note.checked": "Loan request {id}: checked", | LOAN | Keep: staff loan is a generic payroll deduction |
| 305 | `loanask/words.ts:141` | yes, if rendered | "note.signed": "Loan request {id}: signed off", | LOAN | Keep: staff loan is a generic payroll deduction |
| 306 | `loanask/words.ts:142` | yes, if rendered | "note.declined": "Loan request {id}: declined", | LOAN | Keep: staff loan is a generic payroll deduction |
| 307 | `loanask/audit.ts:16` | yes, if rendered | id: "loan-request", label: "Loan request limits" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 308 | `loanask/audit.ts:17` | yes, if rendered | `${who} changed the loan limits or the chain for loan requests.`); | LOAN | Keep: staff loan is a generic payroll deduction |
| 309 | `loanask/audit.ts:22` | yes, if rendered | label: `Loan request ${id}` }; | LOAN | Keep: staff loan is a generic payroll deduction |
| 310 | `loanask/audit.ts:23` | yes, if rendered | const what = `a loan request (${id})`; | LOAN | Keep: staff loan is a generic payroll deduction |
| | **home** | | | | |
| 311 | `home/board/words.ts:258` | yes, if rendered | kind: { "bank-details": "Bank details", letter: "Letters", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 312 | `home/board/words.ts:334` | yes, if rendered | phase: { "bank-details": "Bank details hold the run", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 313 | `home/board/words.ts:337` | yes, if rendered | hrFixing: "HR is fixing bank details for {names}, since {date}. " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 314 | `home/seat/model.ts:57` | yes, if rendered | return { id: "recon", title: "Bank reconciliation", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 315 | `home/seat/model.ts:95` | yes, if rendered | ["Bank reconciliation signed off", signed]] as const; | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 316 | `home/seat/model.ts:165` | yes, if rendered | return { id: "branch", title: `${branch} today`, | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 317 | `home/seat/model.ts:179` | yes, if rendered | finance_officer: "The bank, the claims and the month end.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 318 | `home/seat/model.ts:184` | yes, if rendered | branch_manager: "Your branch, its coverage and its sign-offs.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 319 | `i18n/en/home.ts:6` | yes: i18n text | statusBank: { one: "1 bank detail is missing. Pay is held until it is " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 320 | `i18n/en/home.ts:7` | yes: i18n text | "fixed.", other: "{count} bank details are missing. Pay is held " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 321 | `i18n/en/home.ts:15` | yes: i18n text | primaryIban: "Enter bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 322 | `i18n/en/home.ts:29` | yes: i18n text | approveWaits: "Sign-off waits for bank details for {names}: a " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 323 | `i18n/en/home.ts:33` | yes: i18n text | approveBlocked: { one: "One bank detail is still missing. {name} (HR) " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 324 | `i18n/en/home.ts:34` | yes: i18n text | "is fixing it.", other: "{count} bank details are still missing. " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 325 | `i18n/en/home.ts:43` | yes: i18n text | held: "Held: bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 326 | `i18n/en/home.ts:44` | yes: i18n text | routingNote: "The bank's routing code is not in the code list, so this " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 327 | `i18n/en/home.ts:56` | yes: i18n text | stepBank: "Bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 328 | `i18n/en/home.ts:72` | yes: i18n text | notSent: "Not sent yet: waiting on bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 329 | `i18n/en/home.ts:78` | yes: i18n text | tHeld: "{name}: bank details missing", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 330 | `i18n/en/home.ts:87` | yes: i18n text | tDeferred: "{name}: loan instalment above the cap", | LOAN | Keep: staff loan is a generic payroll deduction |
| 331 | `i18n/en/home.ts:99` | yes: i18n text | useLetter: "Fill from bank letter", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 332 | `i18n/en/home.ts:101` | yes: i18n text | ibanHelp: "AE followed by 21 digits, as on the bank letter", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 333 | `i18n/en/home.ts:140` | yes: i18n text | selfHeld: "Your {month} pay is held until your bank details are " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 334 | `i18n/en/home.ts:176` | yes: i18n text | heldBar: { one: "{count} needs bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 335 | `i18n/en/home.ts:177` | yes: i18n text | other: "{count} need bank details" }, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 336 | `i18n/en/home.ts:355` | yes: i18n text | boardKindBankDetails: "Bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 337 | `i18n/en/home.ts:425` | yes: i18n text | boardPhaseBank: "Bank details hold the run", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 338 | `i18n/en/home.ts:433` | yes: i18n text | boardHrFixing: "HR is fixing bank details for {names}, since {date}. " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **helpdesk** | | | | |
| 339 | `helpdesk/seed.ts:45` | yes, if rendered | queue(2, "customer", L("Digital banking support", "دعم الخدمات الرقمية"), | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 340 | `helpdesk/seed.ts:90` | yes, if rendered | ticket({ n: 2, subject: "Online banking is down for our finance team", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 341 | `helpdesk/seed.ts:104` | yes, if rendered | ticket({ n: 4, subject: "Branch card printer fault, Al Ain", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 342 | `helpdesk/seed.ts:105` | yes, if rendered | body: "The instant card printer at the Al Ain branch stopped working.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 343 | `helpdesk/seed.ts:108` | yes, if rendered | requesterName: "Layla Demo", requesterEmail: "layla@zarqan.example", | ZARQAN | Demo data: replace the Zarqan name with the broker data set (F0b) |
| 344 | `helpdesk/seed.ts:109` | yes, if rendered | category: "Branch equipment", firstResponseAt: at(D1, 14, 30), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 345 | `helpdesk/seed.ts:154` | yes, if rendered | ticket({ n: 11, subject: "Employment letter for a bank", kind: "staff", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 346 | `helpdesk/seed.ts:221` | yes, if rendered | "We are arranging a visit to the branch."), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 347 | `helpdesk/seed.ts:223` | yes, if rendered | "The branch is open until 17:00 and the printer is in the back office."), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 348 | `helpdesk/seed.ts:231` | yes, if rendered | "We have ordered the cheque book. It will be ready at the branch."), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 349 | `helpdesk/seed.ts:237` | yes, if rendered | "Which bank is the letter addressed to? We will wait for your answer."), | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 350 | `helpdesk/seed.ts:249` | yes, if rendered | "Thank you. The letter is prepared for sign-off by the branch."), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 351 | `helpdesk/seed.ts:282` | yes, if rendered | title: L("Branch visit booked", "تم حجز زيارة الفرع"), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 352 | `helpdesk/seed.ts:283` | yes, if rendered | text: L("We have booked a visit to the branch. Our engineer will " + | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 353 | `helpdesk/seed.ts:284` | yes, if rendered | "contact the branch manager on the day.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 354 | `helpdesk/seed.ts:296` | yes, if rendered | ART(1, "Reset your online banking password", | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 355 | `helpdesk/seed.ts:310` | yes, if rendered | "your branch.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 356 | `helpdesk/seed.ts:352` | yes, if rendered | { id: "visit-s1", ticketId: "tk-s4", site: "Al Ain branch, back office", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 357 | `helpdesk/seed.ts:354` | yes, if rendered | note: "Instant card printer. Branch is open until 17:00.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 358 | `helpdesk/areas.ts:47` | yes, if rendered | keywords: "site visit field engineer book branch زيارة موقع" }, | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **reports** | | | | |
| 359 | `reports/source.ts:80` | yes, if rendered | "pay.iban-saved": "Bank account saved", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 360 | `reports/source.ts:81` | yes, if rendered | "pay.iban-cleared": "Bank account cleared", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 361 | `reports/dash/Summary.tsx:136` | yes, if rendered | return { tone: "bad", word: "Held by bank details", who, meta: decides }; | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 362 | `reports/more/source.ts:103` | yes, if rendered | "people with no valid bank account when the brief was written. It " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 363 | `reports/more/source.ts:162` | yes, if rendered | const loansExplain = sumExplain({ id: "loans:outstanding", | LOAN | Keep: staff loan is a generic payroll deduction |
| 364 | `reports/more/source.ts:163` | yes, if rendered | title: "Loans and advances outstanding", subject: "Whole company", | LOAN | Keep: staff loan is a generic payroll deduction |
| 365 | `reports/more/source.ts:164` | yes, if rendered | summary: "The balance still owed on each loan and advance not yet " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 366 | `reports/more/source.ts:172` | yes, if rendered | loanExplain[l.ref] = sumExplain({ id: `loan-balance:${l.ref}`, | LOAN | Keep: staff loan is a generic payroll deduction |
| 367 | `reports/more/source.ts:235` | yes, if rendered | "Loans and advances outstanding": loansExplain, | LOAN | Keep: staff loan is a generic payroll deduction |
| 368 | `reports/more/index.tsx:35` | yes, if rendered | "reports.loans": "Who has a loan or advance, and what is still owed?", | LOAN | Keep: staff loan is a generic payroll deduction |
| 369 | `reports/builder/statutory/templates.ts:80` | yes, if rendered | name: { en: "Monthly salary payments by bank", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 370 | `reports/builder/statutory/templates.ts:90` | yes, if rendered | gaps: [{ en: "The pay lines carry no bank, so the table groups by " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 371 | `reports/builder/statutory/templates.ts:91` | yes, if rendered | "department. Splitting by bank needs a bank field on the pay lines.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 372 | `reports/screens/dashboard-rows.ts:31` | yes, if rendered | : "Bank details to enter before the run can be signed off", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 373 | `reports/screens/dashboard-rows.ts:84` | yes, if rendered | "Net pay with no valid bank account yet"], | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 374 | `i18n/en/reports.ts:60` | yes: i18n text | fileReady: "Ready to upload (not confirmed by MOHRE or a bank test)", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 375 | `i18n/en/swReports.ts:274` | yes: i18n text | bdLoans: "Loans and advances still owed", | LOAN | Keep: staff loan is a generic payroll deduction |
| 376 | `i18n/en/swReports.ts:290` | yes: i18n text | bfNoAccount: "No valid bank account yet", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 377 | `i18n/en/swReports.ts:301` | yes: i18n text | lrTitle: "Loans report", | LOAN | Keep: staff loan is a generic payroll deduction |
| 378 | `i18n/en/swReports.ts:306` | yes: i18n text | lrActive: { one: "{count} active loan", other: "{count} active loans" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| | **desk** | | | | |
| 379 | `desk/cashflow/module.ts:22` | yes, if rendered | keywords: "cash flow forecast payroll bank balance receivables " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 380 | `desk/cashflow/words.ts:19` | yes, if rendered | "balanceLine": "Bank balance, read on {date}", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 381 | `desk/cashflow/words.ts:66` | yes, if rendered | "demo adapter: it reads the last line of the sample bank statement " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 382 | `desk/cashflow/words.ts:77` | yes, if rendered | "ex.needRule": "The file amount is what the pay run pays to bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 383 | `desk/cashflow/words.ts:86` | yes, if rendered | "ex.balStart": "Bank balance", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 384 | `desk/bonus/module.ts:21` | yes, if rendered | keywords: "bonus pool draft branch split share compare sign off " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 385 | `desk/space/seed.ts:23` | yes, if rendered | { id: "z-kh", site: "Khalidiya branch, Abu Dhabi", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 386 | `desk/space/seed.ts:24` | yes, if rendered | name: { en: "Branch floor", ar: "طابق الفرع" }, desks: 4 }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 387 | `desk/space/seed.ts:25` | yes, if rendered | { id: "z-ai", site: "Al Ain branch", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 388 | `desk/space/seed.ts:26` | yes, if rendered | name: { en: "Branch floor", ar: "طابق الفرع" }, desks: 4 }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 389 | `desk/space/model.ts:116` | yes, if rendered | const k = `${p.branch.en}\|${p.departmentId}`; | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 390 | `desk/dupwork/seed.ts:28` | yes, if rendered | status: "open", title: "Order stationery for the branch network" }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 391 | `desk/dupwork/seed.ts:36` | yes, if rendered | status: "open", title: "Plan the December branch rota" }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 392 | `desk/policygap/module.ts:25` | yes, if rendered | "advance loan sign off levels review written records" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 393 | `desk/policygap/words.ts:43` | yes, if rendered | "settings (leave advance, loans, who signs off what) and its own " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 394 | `desk/policygap/words.ts:155` | yes, if rendered | "loan-months.name": "Loan: months to recover it", | LOAN | Keep: staff loan is a generic payroll deduction |
| 395 | `desk/policygap/words.ts:157` | yes, if rendered | "loan-months.where": "Setup, loans", | LOAN | Keep: staff loan is a generic payroll deduction |
| 396 | `desk/policygap/words.ts:158` | yes, if rendered | "loan-months.practice": "{n} loan requests read; {diff} over " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 397 | `desk/policygap/words.ts:167` | yes, if rendered | "loans in {loanLevels}", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **payhist** | | | | |
| 398 | `payhist/module.ts:31` | yes, if rendered | label: { en: "SWIFT bank records", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 399 | `payhist/module.ts:35` | yes, if rendered | keywords: "swift bic code bank record iban account bank details" }, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 400 | `payhist/module.ts:44` | yes, if rendered | title: "Salary history and bank records", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 401 | `payhist/words.ts:14` | yes, if rendered | "na.body": "Salary history and bank records are for HR and the " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 402 | `payhist/words.ts:82` | yes, if rendered | "bank.title": "Bank records and SWIFT codes", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 403 | `payhist/words.ts:84` | yes, if rendered | "and the SWIFT code of their bank. A SWIFT code is checked for its " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 404 | `payhist/words.ts:87` | yes, if rendered | "only your bank can say that. The code is not used in any pay file.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 405 | `payhist/words.ts:92` | yes, if rendered | "bank.record": "Bank record: {name}", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 406 | `payhist/words.ts:94` | yes, if rendered | "bank.routing": "Bank routing code", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 407 | `payhist/words.ts:98` | yes, if rendered | "bank.hrOnly": "Only HR changes a bank record.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 408 | `payhist/words.ts:102` | yes, if rendered | "bank.back": "Bank records and SWIFT codes", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 409 | `payhist/words.ts:106` | yes, if rendered | "sw.bank": "The first four must be letters (your bank).", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 410 | `payhist/words.ts:109` | yes, if rendered | "sw.branch": "The last three must be letters or digits (the branch).", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 411 | `payhist/Banks.tsx:55` | yes, if rendered | <a href={`#/payhist/banks/${r.employeeId}`}> | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 412 | `payhist/Banks.tsx:120` | yes, if rendered | <p><a href="#/payhist/banks">{o.say("bank.back")}</a></p> | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 413 | `payhist/Banks.tsx:162` | yes, if rendered | <a href="#/payhist/banks">{o.say("bank.back")}</a> | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 414 | `payhist/Import.tsx:241` | yes, if rendered | <a href="#/payhist/banks">{o.say("bank.title")}</a> | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 415 | `payhist/audit.ts:33` | yes, if rendered | label: `Bank record, ${name}` }, `${who} ${code === "" | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 416 | `payhist/audit.ts:36` | yes, if rendered | "bank record."); | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **bankfeed** | | | | |
| 417 | `bankfeed/module.ts:25` | yes, if rendered | title: "Bank feeds", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 418 | `bankfeed/words.ts:14` | yes, if rendered | "title": ["Bank feeds", "موجزات البنك"], | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 419 | `bankfeed/words.ts:15` | yes, if rendered | "lede": ["Which bank feeds are on, what each one last read, and what it " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 420 | `bankfeed/words.ts:16` | yes, if rendered | "added to bank reconciliation.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 421 | `bankfeed/words.ts:25` | yes, if rendered | "live.name": ["Live bank feed", "موجز البنك المباشر"], | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 422 | `bankfeed/words.ts:26` | yes, if rendered | "live.note": ["No bank is connected, and none is assumed. A live feed " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 423 | `bankfeed/words.ts:54` | yes, if rendered | "any bank.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 424 | `bankfeed/words.ts:67` | yes, if rendered | "x.dups": ["Lines skipped because a bank's own reference was already " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 425 | `bankfeed/words.ts:69` | yes, if rendered | "repeated bank line as its own exception for a person to decide.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 426 | `bankfeed/words.ts:95` | yes, if rendered | "open.recon": ["Open bank reconciliation", "افتح مطابقة الحساب البنكي"], | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 427 | `bankfeed/words.ts:97` | yes, if rendered | "bank reconciliation.", "البنود الواصلة عبر الموجز تحمل وسم «موجز " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 428 | `bankfeed/words.ts:105` | yes, if rendered | "recon.status": ["Bank feeds", "موجزات البنك"], | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 429 | `bankfeed/audit.ts:14` | yes, if rendered | label: p.feed === "demo" ? "Demo feed" : "Live bank feed" }; | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 430 | `bankfeed/audit.ts:17` | yes, if rendered | `${c.who} tried to read the live bank feed. It is not connected, so ` + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 431 | `bankfeed/areas.ts:12` | yes, if rendered | label: { en: "Bank feeds", ar: "موجزات البنك" }, | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 432 | `bankfeed/areas.ts:15` | yes, if rendered | blurb: "Which bank feeds are on, what each last read, and what it " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 433 | `bankfeed/areas.ts:16` | yes, if rendered | "added to bank reconciliation.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 434 | `bankfeed/areas.ts:17` | yes, if rendered | keywords: "bank feed feeds demo statement lines read pull " + | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| | **pay** | | | | |
| 435 | `pay/gate/checks.ts:59` | yes, if rendered | { id: "iban", label: "Bank details for everyone paid", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 436 | `pay/PastRuns.tsx:41` | yes, if rendered | "loan deduction": "swPay.runWhyLoan", other: "swPay.runWhyOther", | LOAN | Keep: staff loan is a generic payroll deduction |
| 437 | `pay/Loans.tsx:295` | yes, if rendered | signTab(`loan:${l.ref}`), | LOAN | Keep: staff loan is a generic payroll deduction |
| 438 | `i18n/en/swPay.ts:136` | yes: i18n text | "the {run} run being prepared. Today these are loan repayments; " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 439 | `i18n/en/swPay.ts:176` | yes: i18n text | // ---- Loans.tsx ---- | LOAN | Keep: staff loan is a generic payroll deduction |
| 440 | `i18n/en/swPay.ts:177` | yes: i18n text | loanKindLoan: "Loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 441 | `i18n/en/swPay.ts:188` | yes: i18n text | loanTitle: "Loans and advances", | LOAN | Keep: staff loan is a generic payroll deduction |
| 442 | `i18n/en/swPay.ts:189` | yes: i18n text | loanNoun: "loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 443 | `i18n/en/swPay.ts:197` | yes: i18n text | loanEmpty: "No loans or advances match. Clear the search to see all.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 444 | `i18n/en/swPay.ts:198` | yes: i18n text | loanNew: "New loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 445 | `i18n/en/swPay.ts:199` | yes: i18n text | loanGive: "Give a loan or advance", | LOAN | Keep: staff loan is a generic payroll deduction |
| 446 | `i18n/en/swPay.ts:239` | yes: i18n text | runWhyLoan: "loan instalments changed", | LOAN | Keep: staff loan is a generic payroll deduction |
| 447 | `i18n/en/swPay.ts:372` | yes: i18n text | advPeriod: "October 2026, file {file}, to {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 448 | `i18n/en/swPay.ts:407` | yes: i18n text | gateLabelBank: "Bank details for everyone paid", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 449 | `i18n/ar/swPay.ts:182` | yes: i18n text | // ---- Loans.tsx ---- | LOAN | Keep: staff loan is a generic payroll deduction |
| 450 | `i18n/ar/swPay.ts:400` | yes: i18n text | advPeriod: "أكتوبر 2026، الملف {file}، إلى {bank}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **payrun** | | | | |
| 451 | `payrun/FixStep.tsx:32` | yes, if rendered | if (i.code === "DEDUCTION_DEFERRED") return `loan:${i.employeeId}`; | LOAN | Keep: staff loan is a generic payroll deduction |
| 452 | `i18n/en/payrun.ts:59` | yes: i18n text | held: "Held: bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 453 | `i18n/en/payrun.ts:70` | yes: i18n text | fixSub: "What stops pay comes first: a payslip without a valid bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 454 | `i18n/en/payrun.ts:131` | yes: i18n text | blocked: { one: "Bank details still need fixing for {names}. The " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 455 | `i18n/en/payrun.ts:132` | yes: i18n text | "whole run waits until they are right.", other: "Bank details still " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 456 | `i18n/en/payrun.ts:162` | yes: i18n text | fileMeta: "{count} people · {bank} · dated {date}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 457 | `i18n/en/payrun.ts:163` | yes: i18n text | downloaded: "Downloaded at {time}. Upload it to {bank}; {payrollBank} " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 458 | `i18n/en/payrun.ts:165` | yes: i18n text | fileHeadline: "Salary file for {count} people, {amount}, to {bank}, " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 459 | `i18n/en/payrun.ts:168` | yes: i18n text | ready: "Ready to upload to {bank}. Not confirmed by a bank test.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 460 | `i18n/en/payrun.ts:169` | yes: i18n text | readyWps: "Ready to upload to {bank}. Not confirmed by MOHRE or a bank " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 461 | `i18n/en/payrun.ts:176` | yes: i18n text | sumBank: "Bank", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 462 | `i18n/ar/payrun.ts:151` | yes: i18n text | fileMeta: "{count} موظف · {bank} · بتاريخ {date}", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 463 | `i18n/ar/payrun.ts:152` | yes: i18n text | downloaded: "تم التنزيل في {time}. ارفعه إلى {bank}؛ " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 464 | `i18n/ar/payrun.ts:154` | yes: i18n text | fileHeadline: "ملف رواتب لـ {count} موظف، {amount}، إلى {bank}، " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 465 | `i18n/ar/payrun.ts:157` | yes: i18n text | ready: "جاهز للرفع إلى {bank}. لم يتم تأكيده باختبار لدى البنك.", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 466 | `i18n/ar/payrun.ts:158` | yes: i18n text | readyWps: "جاهز للرفع إلى {bank}. لم يتم تأكيده من وزارة الموارد " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **talentx** | | | | |
| 467 | `talentx/succession/seed.ts:23` | yes, if rendered | reason: "Two branches, each run by one manager.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 468 | `talentx/succession/seed.ts:25` | yes, if rendered | impactWhy: "A branch would open late without its manager." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 469 | `talentx/succession/seed.ts:53` | yes, if rendered | action: "Run one branch huddle each week for a quarter.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 470 | `talentx/succession/seed.ts:58` | yes, if rendered | note: "Can hold the branch for a few days only.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 471 | `talentx/succession/seed.ts:59` | yes, if rendered | action: "Complete the branch cash controls course.", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 472 | `talentx/succession/seed.ts:68` | yes, if rendered | p: { kind: "pool", name: "Future branch managers", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 473 | `talentx/succession/seed.ts:69` | yes, if rendered | purpose: "People who could run a branch within three years." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 474 | `talentx/succession/seed.ts:72` | yes, if rendered | reason: "Team lead, asked to shadow a branch manager." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 475 | `talentx/succession/seed.ts:98` | yes, if rendered | reason: "Two branches, each run by one manager." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 476 | `talentx/succession/seed.ts:121` | yes, if rendered | note: "Can hold the branch for a few days only." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 477 | `talentx/succession/seed.ts:127` | yes, if rendered | p: { kind: "pool", name: "Future branch managers", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 478 | `talentx/succession/seed.ts:128` | yes, if rendered | purpose: "People who could run a branch within three years." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 479 | `talentx/succession/seed.ts:131` | yes, if rendered | reason: "Team lead, asked to shadow a branch manager." } }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 480 | `talentx/devplan/seed.ts:87` | yes, if rendered | title: "Credit risk for relationship managers", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| | **people** | | | | |
| 481 | `i18n/en/people.ts:28` | yes: i18n text | colBranch: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 482 | `i18n/en/people.ts:124` | yes: i18n text | hIban: "Bank details entered", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 483 | `i18n/en/people.ts:148` | yes: i18n text | lineLoan: "Loan instalment", | LOAN | Keep: staff loan is a generic payroll deduction |
| 484 | `i18n/en/people.ts:177` | yes: i18n text | wsBranch: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 485 | `i18n/en/people.ts:193` | yes: i18n text | "Pay and bank values are shown only to the seats that may read them.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 486 | `people/Profile.tsx:155` | yes, if rendered | `${shortBranch(x.branch[lang])}` + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 487 | `people/verify/words.ts:7` | yes, if rendered | "short code. Another bank or landlord can enter it on the check " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 488 | `people/verify/words.ts:30` | yes, if rendered | preview: "What a bank sees", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 489 | `people/papers/words.ts:46` | yes, if rendered | "employment-proof": "Proof of employment", "bank-letter": "Bank letter", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 490 | `people/papers/words.ts:57` | yes, if rendered | ["bank-details", "Update bank details"], | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 491 | `people/papers/words.ts:80` | yes, if rendered | "enter-iban": "Enter the bank details in the pay run", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 492 | `people/papers/model.ts:263` | yes, if rendered | row("bank", "Bank details", bank === 0 ? "Every payslip has a bank " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 493 | `people/papers/model.ts:265` | yes, if rendered | : `${items(bank, "person", "people")} without a usable bank ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **setup** | | | | |
| 494 | `setup/structure/Letters.tsx:13` | yes, if rendered | const PURPOSES = ["a bank account", "a rental contract", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 495 | `setup/structure/Letters.tsx:14` | yes, if rendered | "a visa application", "a loan application"]; | LOAN | Keep: staff loan is a generic payroll deduction |
| 496 | `setup/rules/words.ts:88` | yes, if rendered | loanConsentRequired: "A loan is deducted only with the employee's " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 497 | `setup/rules/words.ts:96` | yes, if rendered | deductionOrder: "Deductions come off in a set order; a loan comes " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 498 | `setup/rules/pages.ts:168` | yes, if rendered | r(PAY, "loanConsentRequired", "Loan needs written agreement"), | LOAN | Keep: staff loan is a generic payroll deduction |
| 499 | `setup/rules/pages.ts:185` | yes, if rendered | "bank checks it again when it is uploaded.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 500 | `setup/rules/pages.ts:198` | yes, if rendered | help: "Pay for someone with no bank account stays out of " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 501 | `setup/rules/pages.ts:204` | yes, if rendered | { key: "wps:routing", label: "Bank routing code", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 502 | `setup/rules/pages.ts:206` | yes, if rendered | help: "This bank's routing code is not in that table." }), | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 503 | `setup/rules/pages.ts:239` | yes, if rendered | { key: "co:branches", label: "Locations", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 504 | `setup/rules/data.ts:103` | yes, if rendered | "gpssa,court-debt,overpayment,violation,damage,scheme,loan": | LOAN | Keep: staff loan is a generic payroll deduction |
| 505 | `setup/rules/data.ts:104` | yes, if rendered | "Pension, court debt, overpayment, violation, damage, scheme, loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 506 | `setup/home/summary.ts:76` | yes, if rendered | "setup.wps": "Salary file format and bank", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **bankchan** | | | | |
| 507 | `bankchan/module.ts:23` | yes, if rendered | title: "Bank channel", | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 508 | `bankchan/words.ts:13` | yes, if rendered | title: "Bank channel", | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 509 | `bankchan/words.ts:22` | yes, if rendered | "tab.label": "Bank channel pages", | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 510 | `bankchan/words.ts:117` | yes, if rendered | "stat.off": "Direct bank payment is off. Payments go by the file " + | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 511 | `bankchan/words.ts:119` | yes, if rendered | "stat.on": "Direct bank payment is on. This page shows what was " + | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 512 | `bankchan/words.ts:121` | yes, if rendered | "stat.turnOn": "Turn on Direct bank payment", | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 513 | `bankchan/words.ts:122` | yes, if rendered | "stat.turnOff": "Turn off Direct bank payment", | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 514 | `bankchan/audit.ts:20` | yes, if rendered | id: "direct-bank-payment", label: "Direct bank payment" }; | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 515 | `bankchan/audit.ts:22` | yes, if rendered | `${who} turned Direct bank payment ${a.value ? "on" : "off"}. ` + | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 516 | `bankchan/status/module.ts:13` | yes, if rendered | title: "Direct bank payment status", | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 517 | `bankchan/areas.ts:13` | yes, if rendered | label: { en: "Bank channel", ar: "قناة الدفع البنكية" }, | BANK-OTHER | Module OFF for broker (bank-only by nature) |
| 518 | `bankchan/areas.ts:16` | yes, if rendered | keywords: "bank channel demo channel send salary file supplier " + | PAYROLL-BANK | Module OFF for broker (bank-only by nature) |
| | **budgets** | | | | |
| 519 | `budgets/seed.ts:28` | yes, if rendered | ["Retail and branches", "5010", 95000], | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 520 | `budgets/seed.ts:29` | yes, if rendered | ["Retail and branches", "5020", 48000], | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 521 | `budgets/seed.ts:30` | yes, if rendered | ["Retail and branches", "5030", 1000], | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 522 | `budgets/seed.ts:31` | yes, if rendered | ["Retail and branches", "5040", 4000], | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 523 | `budgets/seed.ts:32` | yes, if rendered | ["Retail and branches", "6530", 2000], | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 524 | `budgets/seed.ts:33` | yes, if rendered | ["Retail and branches", "6660", 1200], | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 525 | `budgets/seed.ts:34` | yes, if rendered | ["Corporate banking", "5010", 130000], | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 526 | `budgets/seed.ts:35` | yes, if rendered | ["Corporate banking", "5020", 66000], | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 527 | `budgets/seed.ts:36` | yes, if rendered | ["Corporate banking", "5030", 1800], | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 528 | `budgets/seed.ts:37` | yes, if rendered | ["Corporate banking", "6610", 5000], ["Corporate banking", "6510", 3000], | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| | **misc** | | | | |
| 529 | `i18n/en/swMisc.ts:95` | yes: i18n text | "Old and new values for bank accounts and salaries changed in this " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 530 | `i18n/en/swMisc.ts:96` | yes: i18n text | "session, with who did it and when. Bank accounts show their last four " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 531 | `i18n/en/swMisc.ts:99` | yes: i18n text | "Nothing has changed yet. Save a bank account or sign off an increase " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 532 | `i18n/en/swMisc.ts:382` | yes: i18n text | pplColIban: "Bank account (IBAN)", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 533 | `i18n/en/swMisc.ts:388` | yes: i18n text | "Edit in place, then save once. Bank accounts and transfers are the " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 534 | `i18n/en/swMisc.ts:397` | yes: i18n text | runColIban: "Bank account (IBAN)", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 535 | `i18n/en/swMisc.ts:413` | yes: i18n text | itemIbanSaved: "Fixed: the bank account is saved.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 536 | `i18n/en/swMisc.ts:414` | yes: i18n text | itemHrEntersBank: "HR enters the bank details. Ask HR below.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 537 | `i18n/en/swMisc.ts:415` | yes: i18n text | itemEnterBank: "Enter the bank account", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 538 | `i18n/en/swMisc.ts:495` | yes: i18n text | netOpenLoans: "Open loans", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **payfx** | | | | |
| 539 | `payfx/leaver.ts:35` | yes, if rendered | lines.push({ id: `loan:${l.ref}`, label: `Loan balance ${l.ref}`, | LOAN | Keep: staff loan is a generic payroll deduction |
| 540 | `payfx/dedbasis-explain.ts:71` | yes, if rendered | "fines and loans decided later reach the next run as they are.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 541 | `payfx/audit.ts:15` | yes, if rendered | : a.draft.kind === "loan" ? "a loan" | LOAN | Keep: staff loan is a generic payroll deduction |
| 542 | `payfx/effects.ts:77` | yes, if rendered | label: r.kind === "loan" ? "Loan repayment" | LOAN | Keep: staff loan is a generic payroll deduction |
| 543 | `payfx/effects.ts:97` | yes, if rendered | label: "Loan repayment", amount: a.instalment, direction: "take", | LOAN | Keep: staff loan is a generic payroll deduction |
| 544 | `payfx/effects.ts:131` | yes, if rendered | { account: "Taken from pay: loans, advances and fines", | LOAN | Keep: staff loan is a generic payroll deduction |
| 545 | `i18n/en/payfx.ts:11` | yes: i18n text | "bonus, loan or recovered fine shows here.", | LOAN | Keep: staff loan is a generic payroll deduction |
| 546 | `i18n/en/payfx.ts:37` | yes: i18n text | kindLoan: "Loan", | LOAN | Keep: staff loan is a generic payroll deduction |
| 547 | `i18n/en/payfx.ts:90` | yes: i18n text | settleFxHead: "Claims, loans and fines", | LOAN | Keep: staff loan is a generic payroll deduction |
| 548 | `i18n/en/payfx.ts:91` | yes: i18n text | settleFxNet: "Settlement after claims, loans and fines", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **item** | | | | |
| 549 | `item/words-payflow.ts:70` | yes, if rendered | "s.close.how2": "Check that the bank statement is reconciled.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 550 | `item/resolve-people.ts:31` | yes, if rendered | "emirates-id": "A lapsed Emirates ID slows down bank and medical " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 551 | `item/resolve-pay.ts:18` | yes, if rendered | SIF_HELD_NO_IBAN: "Bank details missing", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 552 | `item/resolve-pay.ts:19` | yes, if rendered | IBAN_CHECKSUM: "Bank account does not check", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 553 | `item/resolve-pay.ts:25` | yes, if rendered | "enter-iban": ["Enter the bank account in the box below.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 554 | `item/resolve-pay.ts:35` | yes, if rendered | "Confirm the fund and rate with the bank.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 555 | `item/resolve-pay.ts:84` | yes, if rendered | what: `Bank details for ${nameOf(d, emp)}.`, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 556 | `item/resolve-pay.ts:88` | yes, if rendered | state: "done", stateWord: "Fixed: bank account saved", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **acct-split** | | | | |
| 557 | `acct-split/Page.tsx:169` | yes, if rendered | (v) => setExtra(i, { bank: v }), `x${i}-bank`)} | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 558 | `acct-split/module.ts:77` | yes, if rendered | `effective from ${a.effectiveMonth}. A change of bank ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 559 | `acct-split/words.ts:13` | yes, if rendered | "the change of bank details, and the split starts in the pay month " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 560 | `acct-split/words.ts:42` | yes, if rendered | bank: ["Bank name", "اسم البنك"], | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 561 | `acct-split/words.ts:68` | yes, if rendered | heldNote: ["A change of bank details is held until a second person " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 562 | `acct-split/words.ts:98` | yes, if rendered | BANK_REQUIRED: ["Type a bank name.", "اكتب اسم بنك."], | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **me** | | | | |
| 563 | `me/ask/line.ts:57` | yes, if rendered | loan: "A loan instalment is taken from pay, with your consent, in " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 564 | `me/MyProfile.tsx:70` | yes, if rendered | signTab(`bank:${me}`, `privacy:${me}`)]} /> | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 565 | `i18n/en/me.ts:11` | yes: i18n text | held: "Held: bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 566 | `i18n/en/me.ts:34` | yes: i18n text | branch: "Branch", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 567 | `i18n/en/me.ts:42` | yes: i18n text | iban: "Bank account", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 568 | `i18n/ar/me.ts:40` | yes: i18n text | branch: "الفرع", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **rot** | | | | |
| 569 | `i18n/en/rot.ts:51` | yes: i18n text | teamAll: "Everyone at {branch}", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 570 | `i18n/en/rot.ts:85` | yes: i18n text | aApplied: "{who} put the {name} rotation on the {branch} roster from " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 571 | `i18n/en/rot.ts:88` | yes: i18n text | runLine: "{name}, {branch}: {n} people from {from}, {days} days written.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 572 | `i18n/ar/rot.ts:52` | yes: i18n text | teamAll: "الجميع في {branch}", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 573 | `i18n/ar/rot.ts:84` | yes: i18n text | aApplied: "{who} وضع تناوب {name} على جدول {branch} ابتداءً من {from}: " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 574 | `i18n/ar/rot.ts:87` | yes: i18n text | runLine: "{name}، {branch}: {n} أشخاص ابتداءً من {from}، كُتبت {days} " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **books** | | | | |
| 575 | `books/payx/words.ts:148` | yes, if rendered | "bank. This product does not say any bank accepts it. It can be made " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 576 | `books/payx/audit.ts:46` | yes, if rendered | `to the company's bank (layout ${e.layout}).`); | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 577 | `books/payx/areas.ts:15` | yes, if rendered | "rate difference credit note debit note payment file bank layout " + | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| 578 | `books/recurring/seed.ts:29` | yes, if rendered | { id: "rt-seed-chg", name: "Bank account charges accrual", | EMPLOYEE-BANK | Demo data: replace with the broker data set (F0b); no bank wording |
| 579 | `books/recurring/seed.ts:39` | yes, if rendered | note: "Accrued expenses, bank" }, | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| | **feature-switch** | | | | |
| 580 | `feature-switch/words.ts:208` | yes, if rendered | "signs off the split and a second person signs off bank changes. " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 581 | `feature-switch/words.ts:212` | yes, if rendered | keywords: { en: "pay split accounts two bank iban sign off setup", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 582 | `feature-switch/words.ts:216` | yes, if rendered | title: { en: "Direct bank payment status", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 583 | `feature-switch/words.ts:219` | yes, if rendered | "is sent to a real bank.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 584 | `feature-switch/words.ts:222` | yes, if rendered | keywords: { en: "direct bank payment status channel demo connector setup", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **preboarding** | | | | |
| 585 | `preboarding/words.ts:65` | yes, if rendered | kindBank: p("Bank letter", "خطاب البنك"), | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 586 | `preboarding/words.ts:78` | yes, if rendered | whyDetails: p("whether the personal and bank details have been saved", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 587 | `preboarding/words.ts:90` | yes, if rendered | ibanSaved: p("Bank account ending in {last4}. Only these digits are kept.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 588 | `preboarding/words.ts:145` | yes, if rendered | fieldBankName: p("Bank name", "اسم البنك"), | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 589 | `preboarding/words.ts:206` | yes, if rendered | "signed documents once. Bank details are not copied.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **recruiting** | | | | |
| 590 | `recruiting/ats/words-en.ts:69` | yes, if rendered | "sample.sample-rm": "relationship manager", | BANK-ONLY-TERM | Remove for broker; reword (producer, account handler, policy set-up, claims) |
| 591 | `recruiting/words.ts:48` | yes, if rendered | const sign = `Kind regards,\nRecruiting team, ${p.bank}`; | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 592 | `recruiting/words.ts:52` | yes, if rendered | `${p.bank}. We have your application and a member of the ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 593 | `recruiting/words.ts:62` | yes, if rendered | `${p.title} at ${p.bank}. After careful consideration we will not ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 594 | `recruiting/offers.ts:141` | yes, if rendered | ["bank-details", "Bank account details for the salary file", | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **shell** | | | | |
| 595 | `shell/actions/core.ts:97` | yes, if rendered | "bank details" | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 596 | `shell/commands.ts:106` | yes, if rendered | icon: "alert", keywords: "iban bank account details held", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 597 | `shell/CompanyStatus.tsx:31` | yes, if rendered | "bank-details": "HR is finishing bank details before sign-off", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 598 | `i18n/en/shell.ts:56` | yes: i18n text | actBank: "Enter bank details", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 599 | `i18n/en/shell.ts:60` | yes: i18n text | actIban: "Enter bank details for {name}", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **ledger** | | | | |
| 600 | `ledger/words.ts:287` | yes, if rendered | "term.loan": ["loan instalments taken from pay", | LOAN | Keep: staff loan is a generic payroll deduction |
| 601 | `ledger/accounts.ts:70` | yes, if rendered | a("1110", "Staff loans and advances", "قروض وسلف الموظفين", "asset", "debit", | LOAN | Keep: staff loan is a generic payroll deduction |
| 602 | `ledger/accounts.ts:72` | yes, if rendered | "Loan instalments taken from pay.", { payroll: true }), | LOAN | Keep: staff loan is a generic payroll deduction |
| 603 | `ledger/claims-seed.ts:62` | yes, if rendered | note: "Taxi to the branch audit visit and back." }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| | **pro** | | | | |
| 604 | `pro/proExplain.ts:31` | yes, if rendered | notPaid: "Bank charges and the account statement line.", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 605 | `pro/words.ts:25` | yes, if rendered | "h.paidTransfer": "Paid by bank transfer", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 606 | `pro/words.ts:94` | yes, if rendered | "pay.how": "How it was paid", "pay.transfer": "Bank transfer", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| 607 | `pro/words.ts:103` | yes, if rendered | "pay.byTransfer": "bank transfer", "pay.byCheque": "cheque {no}", | BANK-RECON-FEED | Keep generic accounting wording; "Demo" feed label for broker |
| | **bulkexit** | | | | |
| 608 | `bulkexit/words.ts:93` | yes, if rendered | "the payment reference your bank gave.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 609 | `bulkexit/words.ts:115` | yes, if rendered | "why.ref": "Enter the payment reference your bank gave.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 610 | `bulkexit/words.ts:125` | yes, if rendered | "run.ref": "The payment reference your bank gave", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **crm** | | | | |
| 611 | `crm/seed.ts:121` | yes, if rendered | opp(2, "Noor Dental: savings deposit", "comp-s2", "cont-s2", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 612 | `crm/seed.ts:174` | yes, if rendered | version(1, [line("ql-s2", "Deposit set-up and advisory", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 613 | `crm/seed.ts:205` | yes, if rendered | act(2, "meeting", "meeting", "Branch meeting with Dune Logistics", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| | **errors** | | | | |
| 614 | `i18n/en/errors.ts:80` | yes: i18n text | "bank routing code first.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 615 | `i18n/en/errors.ts:82` | yes: i18n text | "and bank routing code first.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 616 | `i18n/en/errors.ts:83` | yes: i18n text | EMPLOYEE_BANK_MISSING: "Some employees have no bank details.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **learning** | | | | |
| 617 | `learning/seed.ts:58` | yes, if rendered | "Finance", "Corporate banking"]); | BANK-OTHER | Demo data: replace with the broker data set (F0b); no bank wording |
| 618 | `learning/seed.ts:77` | yes, if rendered | if (p.department.en === "Retail and branches") { | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 619 | `learning/courses.ts:24` | yes, if rendered | c("c-induction", "Bank induction", "التعريف بالبنك", ORIENT, 90, true, | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **mailmerge** | | | | |
| 620 | `mailmerge/library.ts:114` | yes, if rendered | summary: to("A first-day welcome with manager and branch.", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 621 | `mailmerge/library.ts:118` | yes, if rendered | "{{start_date}} please report to our {{branch}} branch. " + | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 622 | `mailmerge/library.ts:121` | yes, if rendered | "في {{start_date}} إلى فرع {{branch}}. وسيستقبلك {{manager}}.") }, | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **projects** | | | | |
| 623 | `projects/seed.ts:16` | yes, if rendered | { id: "pj-treasury", name: { en: "Treasury process map", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 624 | `projects/seed.ts:118` | yes, if rendered | tk("1", "pj-credit", "Collect the client loan files", "emp-023", | LOAN | Demo data: replace with the broker data set (F0b); no bank wording |
| 625 | `projects/seed.ts:132` | yes, if rendered | tk("8", "pj-treasury", "Interview the treasury team", "emp-012", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| | **security-review** | | | | |
| 626 | `security-review/words.ts:8` | yes, if rendered | "banks usually ask about, with the files that show it.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 627 | `security-review/data.ts:43` | yes, if rendered | "certification and no authority or bank has accepted it. " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 628 | `security-review/data.ts:128` | yes, if rendered | does: { en: "Salaries, bank numbers, ID numbers, payslips, bank " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **api** | | | | |
| 629 | `api/mock/handlers-people.ts:37` | yes, if rendered | if (e.iban === null \|\| e.bank === null) throw notFound("bank details"); | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 630 | `api/mock/sif.ts:83` | yes, if rendered | "some employees have no bank details", { employeeIds: missing }); | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **benchmarks** | | | | |
| 631 | `benchmarks/sample.ts:19` | yes, if rendered | row("3", "Retail and branches", "7,200", "8,800", "10,400"), | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 632 | `benchmarks/sample.ts:24` | yes, if rendered | row("7", "Corporate banking", "24,500", "29,500", "34,500"), | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **billing** | | | | |
| 633 | `billing/seed.ts:29` | yes, if rendered | name: { en: "Treasury process map", ar: "خريطة عمليات الخزينة" }, | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| 634 | `billing/seed.ts:49` | yes, if rendered | name: { en: "Branch footfall study", ar: "دراسة حركة الفروع" }, | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| | **dedbasis** | | | | |
| 635 | `dedbasis/module.ts:28` | yes, if rendered | "loan instalment advance recovery taken from policy article 25" }, | LOAN | Keep: staff loan is a generic payroll deduction |
| 636 | `i18n/en/dedbasis.ts:11` | yes: i18n text | typeLoan: "Loan instalments", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **emirati** | | | | |
| 637 | `emirati/words.ts:30` | yes, if rendered | "tbc.ref": "Reference only, not a target for this company: a CBUAE " + | REGULATOR | Module OFF for broker (bank-only by nature) |
| 638 | `emirati/words.ts:36` | yes, if rendered | "and others, with key positions in detail (CBUAE C 6/2025, Art 3).", | REGULATOR | Module OFF for broker (bank-only by nature) |
| | **exitdoc** | | | | |
| 639 | `i18n/en/exitdoc.ts:106` | yes: i18n text | "29(1) lists what may be deducted from end-of-service pay (loans and " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 640 | `i18n/en/exitdoc.ts:214` | yes: i18n text | hintDeductions: "Loans, overpayments and court debts, per Executive " + | LOAN | Keep: staff loan is a generic payroll deduction |
| | **filedrop** | | | | |
| 641 | `filedrop/words.ts:39` | yes, if rendered | "ui.lede": ["Send scheduled report files to a bank or another file " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| 642 | `filedrop/words.ts:105` | yes, if rendered | "report.bank-pay": ["Payroll bank file", "ملف الرواتب البنكي"], | PAYROLL-BANK | Keep: payroll bank is a tenant word (payrollBank / {bank}) |
| | **geofence** | | | | |
| 643 | `i18n/en/geofence.ts:27` | yes: i18n text | demoBranch: "Branch, inside the site", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| 644 | `i18n/en/geofence.ts:69` | yes: i18n text | peopleBranch: "Branch staff", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **grid** | | | | |
| 645 | `grid/sheets/RunSheet.tsx:44` | yes, if rendered | text: (x) => x.inFile ? "Yes" : "Held, no bank account" }, | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 646 | `grid/sheets/PeopleSheet.tsx:111` | yes, if rendered | const parts = [ibans.length > 0 && `${ibans.length} bank ` + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **leaveadv** | | | | |
| 647 | `leaveadv/words.ts:102` | yes, if rendered | "why.open-loan": "A loan or an advance is still being repaid or " + | LOAN | Keep: staff loan is a generic payroll deduction |
| 648 | `leaveadv/words.ts:122` | yes, if rendered | "pol.loan": "A person still repaying a loan or an advance asks again " + | LOAN | Keep: staff loan is a generic payroll deduction |
| | **meetings** | | | | |
| 649 | `meetings/model.ts:120` | yes, if rendered | durationMin: 30, link: "https://meet.example.test/zarqan-standup", | ZARQAN | Read the company name from the tenant identity; remove the literal |
| 650 | `meetings/model.ts:134` | yes, if rendered | durationMin: 45, link: "https://meet.example.test/zarqan-payroll", | ZARQAN | Read the company name from the tenant identity; remove the literal |
| | **review360** | | | | |
| 651 | `review360/seed.ts:48` | yes, if rendered | ans("emp-018", "emp-019", sc(3, 4, 4, 3, 3), "Good with branch staff."), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| 652 | `review360/seed.ts:55` | yes, if rendered | ans("emp-016", "emp-001", sc(4, 4, 5, 4, 4), "Owns the branch plan."), | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| | **ux** | | | | |
| 653 | `ux/shell/words.ts:86` | yes, if rendered | "act.loans": "Open loan requests", | LOAN | Keep: staff loan is a generic payroll deduction |
| 654 | `ux/shell/words.ts:92` | yes, if rendered | "seat is offered the pay run, loan requests and the audit trail.", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **welcome** | | | | |
| 655 | `i18n/en/welcome.ts:10` | yes: i18n text | s3Body: "Missing and mistyped bank details are caught before the " + | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| 656 | `i18n/en/welcome.ts:23` | yes: i18n text | fixed: "Bank details entered", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **auditdiff** | | | | |
| 657 | `auditdiff/model.ts:69` | yes, if rendered | field: "Bank account", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **contracts** | | | | |
| 658 | `contracts/seed.ts:43` | yes, if rendered | { n: 3, en: "Branch lease, Al Reem Island", ar: "إيجار الفرع، جزيرة الريم", | BRANCH | Demo data: replace with the broker data set (F0b); no bank wording |
| | **dataimport** | | | | |
| 659 | `dataimport/strings.ts:25` | yes, if rendered | "category and bank details.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **demo-connectors** | | | | |
| 660 | `demo-connectors/sales.ts:56` | yes, if rendered | { ext: "S-1005", name: "Blue Dune Schools deposit scheme", | BANK-ONLY-TERM | Demo data: replace with the broker data set (F0b); no bank wording |
| | **directorysync** | | | | |
| 661 | `i18n/en/directorySync.ts:3` | yes: i18n text | * bank's directory. Demo connectors only: fictional data, nothing sent. | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **docs** | | | | |
| 662 | `docs/sample-pages.ts:199` | yes, if rendered | "Banking services (sample)"]], { Expires: "expiry", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **errors-gaps** | | | | |
| 663 | `i18n/en/errors-gaps.ts:8` | yes: i18n text | "the supplier's bank letter.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |
| | **flags** | | | | |
| 664 | `i18n/en/flags.ts:42` | yes: i18n text | cutoffHelp: "A claim, correction, loan, fine, bonus or reimbursement " + | LOAN | Keep: staff loan is a generic payroll deduction |
| | **locationtrail** | | | | |
| 665 | `i18n/en/locationtrail.ts:78` | yes: i18n text | siteAd: "the Abu Dhabi branch site", | BRANCH | Keep: brokers have branches; sample branch names are demo data |
| | **netchange** | | | | |
| 666 | `netchange/breakdown.ts:29` | yes, if rendered | loan: "Loan repayment", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **okrops** | | | | |
| 667 | `i18n/en/swOkrOps.ts:76` | yes: i18n text | "Each department's objectives are open to all staff of the bank: it is " + | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **pos** | | | | |
| 668 | `pos/words-en2.ts:22` | yes, if rendered | "nothing is sent to a bank or to anyone else.", | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **resign** | | | | |
| 669 | `resign/life-words.ts:19` | yes, if rendered | stepClear: "Loans and advances cleared", | LOAN | Keep: staff loan is a generic payroll deduction |
| | **secip** | | | | |
| 670 | `i18n/ar/secIp.ts:8` | yes: i18n text | // NEEDS NATIVE REVIEW: mirrors the English lede (no bank word). | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **second-step** | | | | |
| 671 | `second-step/words.ts:33` | yes, if rendered | "a.bank-detail-change": ["Bank detail change", "تغيير بيانات الحساب البنكي"], | BANK-OTHER | Review: say "the bank" only for the payroll bank; else remove for broker |
| | **tenant** | | | | |
| 672 | `tenant/say.ts:29` | yes, if rendered | : "the Central Bank"; | REGULATOR | Remove for broker; the neutral regulator word (say.ts) only |
| | **w2f** | | | | |
| 673 | `i18n/en/swW2F.ts:10` | yes: i18n text | "Save a bank account or sign off an increase and it appears here.", | EMPLOYEE-BANK | Keep: staff bank details are generic, every employer has them |

