STATUS: DONE

# AW3: back office flow walk (broker edition)

Build: `origin/claude/broker-int` at aa0b7ca49, served with
`E2E_COMPANY=broker E2E_PORT=4503 node scripts/e2e-shard.mjs serve`.
Walked with Playwright at 1440 x 900 as gm (Yousef Al Hammadi, principal
broker, localStorage signedIn=gm), as back office (George Haddad and
Khalfan Al Ghfeli, via "Sign in as ..."). Demo clock: 27 October 2026.
No product code changed. State lives in the browser tab, so every
scenario below started from a fresh seed.

Addresses: the brief says `#/broker-commissions/...`. The real tab
links are `#/broker/commissions/overview|statements|expected|splits|vat`
(both spellings resolve; row links inside the pages write the
`broker-commissions` form). Group medical is
`#/broker/group-medical/cli-001/...`. The ledger is `#/ledger/journals`.

## Reading the table

OK = right. ODD = works but wrong word, wrong figure label or
confusing. BROKEN = dead, wrong, or two pages disagree.
"FM" below = "figure agrees with the other pages".

## Step table

| # | Seat | Address | Action | Result | Verdict | Detail |
|---|---|---|---|---|---|---|
| 1 | gm | #/bkprem/premiums | Open book | 127 invoices, chips All 127 / Overdue 6 / Owed in total 13 / Paid 101 | ODD | Chip "Owed in total 13" is not the total owed: Home says 19 invoices owe money (13 + 6 overdue). Label or count is wrong. |
| 2 | gm | #/bkprem/premiums | Read Owed column | Paid rows show the word "None" | ODD | Should read AED 0.00 or a dash. Visible in the screenshot. |
| 3 | gm | #/bkprem/premiums | Search, filter chips | Filters work, no errors | OK | |
| 4 | gm | #/bkprem/past-due | Open | 6 rows, total 26,061.00 + 6,914.25 + 1,638.00 + 5,176.50 + 2,032.80 + 3,836.70 = AED 45,659.25 | OK | Same figure as Home (George) and gm Home. |
| 5 | gm | #/bkprem/past-due | Compare with insights and clients | Insights tile "Past due" = AED 58,340.49, 9 invoices. Clients list shows 25 clients "Overdue". | BROKEN | The 3 extra invoices are part-paid ones with missed instalments: Nabil Malik 11,513.26 + Sand Demo Catering 660.47 + Noor Nasser 507.51 = 12,681.24. Past due page and Home leave them out, insights and clients include them. The page text even says "or missed instalments". |
| 6 | gm | #/bkprem/past-due | Footer | "Rules as we read them." under the table | ODD | Reads like a claim about rules; no rule is named. |
| 7 | gm | #/bkprem/invoice/inv-0088 | Open (Anand Iyer, 16,647.75, due 9 Nov 2026) | Total / Paid / Owed / Due shown | ODD | No premium, no VAT, no fee lines. "Invoice = premium + VAT" cannot be seen on the invoice. The ledger journal does show it (step 29). |
| 8 | gm | invoice | Header status pill | Says "Open" when Owed is AED 0.00 (after full pay) and when Part paid | BROKEN | List says Paid / Part paid, invoice says Open, client page says "Invoiced". Four words for one state. |
| 9 | gm | invoice | "Make a payment link" | https://pay.demo.example/l/001-00088 plus Card, Wallet, Instalments buttons | OK | Demo line present, no "approved". |
| 10 | gm | invoice | Card | Paid 16,647.75, Owed 0.00, receipt RC-L-0001 27 October 2026 | OK | Instalments block says "None". |
| 11 | gm | invoice | "Set up 4 instalments" | 4,161.93 on 9 Nov, 9 Dec, 8 Jan 2027, and 4,161.96 on 7 Feb 2027 = 16,647.75 | OK | Matches demo script part 5b. |
| 12 | gm | invoice | Pay instalment 1 by Card | Paid 4,161.93, Owed 12,485.82, receipt 4,161.93 | OK | Owed and receipt right. |
| 13 | gm | invoice | Look at the plan after step 12 | Plan is rebuilt: 3,121.45 / 3,121.45 / 3,121.45 / 3,121.47. Instalment 1 reads "AED 3,121.45 Paid" while the receipt says 4,161.93. | BROKEN | Paid instalment changed amount. Schedule should keep 4,161.93 Paid, then 4,161.93 x 2 and 4,161.96 open. |
| 14 | gm | invoice | Look for "record a payment" and "part payment" buttons | None. Only the simulated link (Card, Wallet, Instalments) pays. | ODD | A back office cannot record a bank transfer or cash receipt or a custom part payment, although 120 seeded payments say "transfer". |
| 15 | gm | invoice | Look for cancel, credit, refund | No cancel or credit button anywhere. Credit notes exist only as seed data. | ODD | Cancellation with credit cannot be shown live. |
| 16 | gm | #/bkprem/premiums (after 12) | Row INV-00088 | "Part paid", Owed 12,485.82 | OK | |
| 17 | gm | #/broker/clients/cli-074 (after 12) | Client page invoice row | INV-2026-00088 still "Invoiced" | BROKEN | Disagrees with list (Part paid). Dates here are ISO ("Due 2026-11-09") but "9 November 2026" elsewhere. |
| 18 | George | #/home (after 12) | Premiums due | 115,810.93 becomes 111,649.00 (minus 4,161.93) | OK | Still "19 invoices". |
| 19 | George | #/bkprem/cash (after 12) | Collected, Outstanding, Net | Collected 2,322,480.58 becomes 2,326,642.51; Outstanding 115,810.93 becomes 111,649.00; Net 2,286,634.98 becomes 2,290,796.91 | OK | Billed = Collected + Outstanding holds. |
| 20 | George | #/bkprem/cash | Base figures | Motor 219,100.56 + Medical 2,219,190.95 = 2,438,291.51; credit notes 10,533.76 + 25,311.84 = 35,845.60 | OK | Every row adds up. |
| 21 | George | #/ledger/journals (after 12) | Count journals | 273 before and 274 after the payment | ODD | The new payment journal is not found by invoice number in the list (search for 00088 only finds the issue journal AP-0088). Could not confirm where it landed. |
| 22 | George | #/ledger/journals | Open page | 271 journals, first block is the payroll posting matrix ("Pay run signed off", "Salary file marked as paid") | ODD | Broker back office lands on payroll wording first. No search or filter on 273 rows. |
| 23 | George | #/ledger/journals/broker:prem:issue:inv-0094 (AP-0094) | Open invoice journal | Dr 1310 Trade receivables 1,575.00; Cr 2010 Trade payables 1,500.00; Cr 2310 Output VAT 75.00 | OK | Invoice = premium + 5% VAT. Balances. |
| 24 | George | journal AP-0094 | Read label | Type "Supplier bill or payment", rule "supplier-payables v1" | ODD | A premium invoice to a client is called a supplier bill. |
| 25 | George | journal AP-0197 (payment on INV-00061) | Open | Dr 1010 Cash 988.05; Cr 1310 Trade receivables 988.05 | OK | Equals invoice total AP-0061 988.05. |
| 26 | George | journal AP-0249 (CN-NJM-2026-00030M cancelled) | Open | Dr 2010 1,420.18, Dr 2310 71.01, Cr 1310 1,491.19 | OK | 71.01 is 5% of 1,420.18. |
| 27 | George | journal AP-0102 (endorsement credit, INV-00102 -507.91) | Open | Dr 2010 483.72, Dr 2310 24.19, Cr 1310 507.91. List row says "Endorsement invoice" with +507.91 | ODD | A credit is labelled as an invoice with a positive amount. |
| 28 | George | #/ledger/journals | Count by kind | 120 issue + 7 endorse-credit = 127 invoices; 120 pay; 5 cancel | OK | Ties to the premium book. |
| 29 | George | #/ledger/journals | Look for commission income, VAT on brokerage, producer cost postings | None. Those BRK-... journals (BK-1210, BK-4100, BK-2150, BK-5100, BK-2310) exist only on the VAT page. | BROKEN | Two charts of accounts: ledger uses 1310, 2010, 2310; the VAT page uses BK-xxxx. Commission is never posted to the ledger. |
| 30 | George | #/reports (rail "Reports 3") | Click rail | Lands on #/reports/journal "Payroll journal" (salary cost by department, 941,803.51) | ODD | No broker income, commission or VAT report under Reports. #/reports itself says "This page is for the principal broker". |
| 31 | George | #/ledger/feed | Open | "This page is for the principal broker" | OK | Clean refusal. |
| 32 | George | #/ledger/periods, /export | Open | Periods Aug, Sep closed; Oct, Nov, Dec open; export has Download CSV / Excel | OK | |
| 33 | gm | #/broker/commissions/overview | Open | Received 12,315.18; expected 12,304.38; difference -10.80; signed off 0 of 6; 4 lines to resolve | OK | Rows add up: expected 1,099.02 + 240.06 + 1,273.70 + 1,028.39 + 7,293.08 + 1,370.13 = 12,304.38; received 1,802.82 + 240.06 + 811.55 + 1,028.39 + 7,062.23 + 1,370.13 = 12,315.18; -703.80 + 462.15 + 230.85 = -10.80. |
| 34 | gm | overview | Compare with DEMO-SCRIPT part 10 | Script: received 12,332.68, expected 12,321.88, splits 11,628.88, VAT 621.09, due 115,758.43, overdue 45,606.75 | BROKEN | Every script figure is out of date. Real: 12,315.18 / 12,304.38 / 11,611.38 / 620.22 / 115,810.93 / 45,659.25. Commission side differs by 17.50, premium side by 52.50. The presenter will read the wrong numbers. |
| 35 | gm | overview | Press each insurer figure ("How this is worked out") | Pop-over opens with the plain-words rule | OK | Only the first was verified by hand; the automatic sweep got blocked clicks (see step 56). |
| 36 | gm | overview | Download PDF, Print, Copy link, Download | No visible change and no error | ODD | No toast or file confirmation seen. Not a crash. |
| 37 | gm | #/broker/commissions/statements | Open list | 6 statements; Najma "13 lines", Hayat 11, Sadaf 14 | ODD | Najma detail says "All lines 14" (12 matched + 2 to resolve). List 13, detail 14. |
| 38 | gm | statement Najma | Open | 2 to resolve: NJM-2026-00029M clawback expected -153.69, statement -197.52, diff +43.83; NJM-2026-00050M expected 418.32, statement 0.00, diff +418.32 | OK | 43.83 + 418.32 = 462.15 = statement difference. Matches script. |
| 39 | gm | statement Najma | Press Sign off before resolving | Button disabled | OK | |
| 40 | gm | statement Najma | "Dispute with the insurer" on clawback | "Disputed with the insurer" + Undo; header 2 to resolve becomes 1; text "1 lines need a step" | ODD | Grammar: "1 lines". |
| 41 | gm | statement Najma | "Ask the insurer to pay" on missing line | "Asked the insurer to pay" + Undo; status "Ready to sign off"; "Every line is resolved. It can be signed off." | OK | Drafts labelled "Demo, not sent". |
| 42 | gm | statement Najma | Sign off | "Signed off on 27 October 2026." + "Take back the sign-off" | OK | Matches script. |
| 43 | gm | overview after 42 / George Home | Signed off count; Home | Overview "1 of 6" (Mizan test: 1 of 6); Home "5 insurer statements wait to reconcile" | OK | Updates everywhere. |
| 44 | gm | statement Najma | Tabs To resolve / All lines / About | All three switch; All lines lists 14 rows each with Matched or Mismatch; About says Matched lines 12 | OK | |
| 45 | gm | statement Najma | Resolve buttons offered on every mismatch | "Ask the insurer to pay" offered on the clawback where insurer took too much back; "Dispute" offered where it left a line off | ODD | Four buttons on every line, no hint which one fits. |
| 46 | gm | statement Hayat | Open | UNK-2026-99999M "not in our book", statement paid 703.80, expected 0.00, diff -703.80. Buttons: Hold for a look, Ask the insurer to pay, Dispute, Accept their figure | ODD | Insurer overpaid; "Ask the insurer to pay" makes no sense here. |
| 47 | gm | statement Mizan / Ofuq / Wahat | Open | "Every line matches what we expected", 0 to resolve, Sign off enabled | OK | |
| 48 | gm | #/broker/commissions/expected | Open | 132 expected lines; rate x net premium: NJM-2025-00001H net 405,450.00 x 8.00% = 32,436.00 | OK | Invoice 425,722.50 = 405,450.00 x 1.05. |
| 49 | gm | expected | Chip "To look at 3" | 3 lines (clawback, Sadaf wrong rate 646.38 vs 415.53, Najma missing) but overview says 4 lines | ODD | Hayat's unknown policy has no expected row, so 3 vs 4. Not explained on the page. |
| 50 | gm | expected | "received" state | No page or button marks a statement "received" or records the money | BROKEN | BROKER-STATES `commission: ... resolved -> received` is not reachable; signed off is the last step. |
| 51 | gm | #/broker/commissions/splits | Open | Paid out 11,611.38: PR-01 2,363.64 + PR-02 1,830.50 + PR-03 1,611.59 + AH-01 814.00 + AH-02 927.71 + Agency 4,063.94 = 11,611.38 | OK | Adds up, and 7,547.44 (the five people) equals the ledger producer cost journal on the VAT page. |
| 52 | gm | splits | Compare with commission | Commission received 12,315.18, expected 12,304.38, splits 11,611.38; gap 693.00 | ODD | Nothing on the page says why splits are lower than commission. |
| 53 | gm | splits/PR-01 | Open | 15 lines, each 50.00% of commission paid (703.80 -> 351.90) | ODD | First line is 703.80 on HYT-2026-00079H: same amount as the unknown policy overpayment on Hayat (703.80). Looks like a coincidence in seed data; check. |
| 54 | gm | #/broker/commissions/vat | Open | Commission 12,304.38 + fees 100.00 = 12,404.38; VAT 5% = 620.22; with VAT 13,024.60 | OK | 12,404.38 x 5% = 620.219. |
| 55 | gm | vat | Compare journal lines | Journal VAT credits 54.95 + 12.00 + 63.69 + 51.42 + 364.65 + 68.51 = 615.22; headline 620.22 | ODD | 5.00 gap is VAT on the 100.00 fee, which has no journal line. Also the 100.00 fee cannot be traced: fee invoices INV-125..127 are 105.00 each, due Dec 2025 and Feb 2026, not October. |
| 56 | George | commissions pages | Automatic click on every button | Download PDF, Print: no change. Some figure pop-overs: click timed out when run by index | ODD | May be test artefact (overlapping row link). Not confirmed by hand beyond step 35. |
| 57 | George | statement Najma | Sign off | Enabled after lines resolved (Mizan: enabled) | OK | BROKER.md says principal broker signs off; script part 10 has George do it. Home notice says "before the principal broker signs off". Pick one. |
| 58 | Khalfan | statement Mizan, Hayat | Open | No Sign off button at all | OK | Read-only role. No button hint says why. |
| 59 | Khalfan | #/broker/insights, #/home | Open | Insights refused ("principal broker and the sales team manager"); Home same as George | OK | |
| 60 | gm | #/home | Read | Policies in force 82; annual premium in force 2,166,369.00; "Mismatches waiting for sign-off 4: 3 statements to resolve, 3 ready" | OK | Script part 11 says 2,166,355.00: out of date by 14.00. |
| 61 | gm | #/broker/insights | Read | In-force 2,166,369.00 (same as Home); "Against a year ago +769.2%, 30 policies a year ago" | ODD | +769.2% reads as a bug in front of a client. |
| 62 | gm | #/broker/group-medical/cli-001/endorsements | Open | 4 rows. Leaver Reem Younis -1,258.79 applied = INV-00096 credit -1,258.79. Baby Younis 498.82 = INV-00098 invoiced 498.82. Karim Darwish 1,163.43 = payment on INV-00097. Leaver Reem Sabbagh -723.29 sent to insurer | OK | Seed endorsements flow to premiums and ledger. |
| 63 | gm | .../cli-001/add | Fill a new joiner, "Work out and record the endorsement" | Row appears: Requested, waiting for the account handler, AED 581.47 | OK | Form works. No visible confirmation on the form page itself. |
| 64 | gm | endorsements | Send to the insurer (demo) | "Sent to the insurer (demo)", "Waiting for the insurer's reply (demo)" | OK | Outside system step is separate, good. |
| 65 | gm | endorsements | Record the insurer's reply (demo) | "Confirmed by the insurer (demo)", "Waiting for the back office" | OK | |
| 66 | George | #/home | Look | "Group medical changes to invoice 1" | OK | Appears as expected. |
| 67 | George | endorsements | Raise the charge | "Charge invoiced", then "Mark as applied", then "Applied", "Nothing waits on anyone" | OK | State words match BROKER-STATES. |
| 68 | George | #/bkprem/premiums, cash, Home, ledger | After step 67 | Premium list still 127 invoices; Home Premiums due still 115,810.93; cash unchanged; journals still 273; Home card back to 0 | BROKEN | "Charge invoiced AED 581.47" creates no invoice and no journal. A new endorsement never reaches accounts. Only the seed endorsements are in the book. |
| 69 | gm | any account page | Hide amounts | Overview, premiums, invoice, VAT, splits, ledger, cash, Home: no AED figure visible | OK | "Amount hidden" shown. |
| 70 | all | all pages | Console errors, page errors | 0 | OK | |
| 71 | all | all pages | Word check | No "approved". Spelling British. "Demo" on every insurer. | OK | "Sahra Demo Insurance Brokers". |
| 72 | sign-in | / | Sign-in page | Staff "Anand Iyer, IT manager" has the same name as client Anand Iyer (WHT-2026-00088H) | ODD | Confusing on stage when the demo opens that client. |

## Top 10 to fix before the demo

1. **Past due disagrees (step 5).** `#/bkprem/past-due` and Home show
   6 invoices, AED 45,659.25. `#/broker/insights` shows 9 invoices,
   AED 58,340.49; clients list shows 25 overdue. Part-paid invoices with
   missed instalments are in one count and not the other. Likely files:
   `src/broker-premiums/world.ts` (lines 146 to 170, `pastDue`),
   `src/broker-premiums/hooks.ts`, `src/broker-insights/model.ts`,
   `src/broker-clients/model.ts`.
2. **New endorsement charge never reaches accounts (step 68).** After
   "Raise the charge" no invoice, no journal, no change to Premiums due.
   Likely: `src/broker-group-medical/endorse.ts`, `state.ts`,
   `src/broker-premiums/source.ts` and `world.ts` (only seed data is
   read), `postings.ts`.
3. **Instalment plan rewrites after a payment (step 13).** Paid
   instalment 1 changes from 4,161.93 to 3,121.45 while the receipt is
   4,161.93. Keep the schedule, reduce only the open ones. Address
   `#/bkprem/invoice/inv-0088`. Likely: `src/broker-premiums/state.ts`,
   `InvoicePage.tsx`, `provider.ts`.
4. **Demo script figures are stale (step 34, 60).** Part 10 and 11:
   received 12,332.68 -> 12,315.18; expected 12,321.88 -> 12,304.38;
   splits 11,628.88 -> 11,611.38; VAT 621.09 -> 620.22 (income
   12,421.88 -> 12,404.38; with VAT 13,042.97 -> 13,024.60); premiums due
   115,758.43 -> 115,810.93; overdue 45,606.75 -> 45,659.25; in-force
   2,166,355.00 -> 2,166,369.00. Fix `docs/broker/DEMO-SCRIPT.md` (or the
   seed if the script was the intended truth).
5. **Invoice status pill says "Open" in every state (step 8, 17).**
   `#/bkprem/invoice/inv-0088` shows Open when paid or part paid; the
   client page shows "Invoiced" when the list says "Part paid". One
   status function. Likely: `InvoicePage.tsx`, `src/broker-clients/detail.ts`,
   `world.ts` `statusOf`.
6. **Invoice page has no premium/VAT lines (step 7).** Show premium, VAT
   5%, fee and total so "invoice = premium + VAT" is visible.
   `InvoicePage.tsx`.
7. **Commission is not in the ledger (step 29) and premium journals are
   named "Supplier bill or payment" (step 24, 27).** `#/ledger/journals`
   has no commission income, VAT on brokerage or producer-cost journals;
   the VAT page uses BK-xxxx accounts, the ledger 1310/2010/2310.
   Endorsement credits are labelled "Endorsement invoice" with a positive
   amount. Likely: `src/broker-premiums/postings.ts`,
   `src/broker-commission/model.ts` (journal build), `src/ledger/module.ts`
   (source label "supplier-payables v1").
8. **No way to show "record a payment", "part payment", "cancellation"
   live, and no "received" step for commission (steps 14, 15, 50).** The
   brief's states `part-paid`, `credited` and `received` can only be seen
   from seed data. If the demo promises them, add the button or take them
   out of the script. Likely: `InvoicePage.tsx`;
   `src/broker-commission/StatementPage.tsx`, `state.ts`.
9. **Wrong or odd words (steps 1, 2, 6, 40, 45, 46, 61).** "Owed in total
   13" (should be "Owed" 19, or "Not yet due" 13); "None" in the Owed
   column; "1 lines need a step" (`StatementPage.tsx:96`); "Rules as we
   read them." footer; "Ask the insurer to pay" offered on an
   overpayment (Hayat UNK-2026-99999M); "+769.2% against a year ago".
   Likely: `src/broker-premiums/View.tsx`, `words.ts` files in
   `broker-premiums`, `broker-commission`, `broker-insights`.
10. **Reports and Ledger tabs open payroll first (steps 22, 30).** George's
    rail "Reports" lands on `#/reports/journal` "Payroll journal"; the
    ledger journals page leads with "Pay run signed off". A broker
    audience will look for commission and VAT reports. Re-point the rail
    to `#/bkprem/cash` or add the broker reports, and put premium rows
    first. Likely: the sector rail config and `src/ledger/` page order.

Smaller: splits (11,611.38) are 693.00 below commission with no
explanation (step 52); fee 100.00 on the VAT page has no invoice and no
journal (step 55); statement list Najma "13 lines" vs detail 14
(step 37); date formats mix ISO ("2026-11-09") and long ("9 November
2026") on client pages (step 17); staff and client both named Anand Iyer
(step 72); Download/Print give no feedback (step 36).

## What was clean

Hide amounts masks every figure; no console or page errors; no
"approved" anywhere; British spelling; all drafts to insurers say
"Demo, not sent"; sign-off, dispute and ask-to-pay work, undo works;
Home counts update after sign-off and after payment; cash flow, expected
commission and journal arithmetic add up; bank seats were not tested
(out of scope).
