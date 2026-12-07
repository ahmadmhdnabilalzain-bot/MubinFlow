STATUS: DONE

# AW6: client app flow walk (UAE broker demo)

Read-only walk of the broker CLIENT app. No product code changed. Built from `origin/claude/broker-int` at `13c0bd8c1`, served with `E2E_COMPANY=broker E2E_PORT=4506 node scripts/e2e-shard.mjs serve`. Sign-in is the stored word `client:<id>`, first load only, so the gm check in each run keeps the same browser session.

Raw evidence (not committed) is in the session scratchpad: crawl JSON per client and viewport, and the end-to-end text dumps.

## Who was walked

| Client | Why | Result |
|---|---|---|
| **cli-053** Faisal Barakat | Brief's family: household head, motor comprehensive, family medical Enhanced Care (standard network) | Walked at 1440 and 390 |
| **cli-001** Harbour Demo Logistics LLC | Brief's company with group medical | **Cannot sign in.** Sign-in lists household heads only (`broker-client/viewer.ts` `clientSignInHeads`). `client:cli-001` lands on the staff sign-in screen, and every client route shows "This page is not part of your account". Walked at both sizes to confirm; no client page reached. Replaced per brief by cli-016. |
| **cli-016** Mazen Farouk | Replacement household for the company: family medical Premier Care (premier network) plus 3 motor policies | Walked at 1440 and 390 |
| **cli-099** Nadia Aziz | Brief's single person, motor only (no household, one motor comprehensive policy) | Walked at 1440 and 390 |
| cli-066 Reem Rahman | Found during selection: she is the spouse in household hh-017, not a single. Crawled as an extra household-member check | Walked at 1440 and 390, no problems |

## Method

1. Crawl: on each of the 7 client pages, every visible link and button in the nav and main area was clicked one at a time. Recorded per click: route, heading, dialog, console and page errors, sideways scroll, and banned words (approved, placeholder, coming soon, commission, TODO, NaN, undefined, and similar). Sign out was skipped because it ends the session.
2. Small targets: every visible button and link measured under 44 px.
3. Flows: claims (motor and medical), payments (card, wallet, instalments), messages, documents download, then the gm seat in the same session to check the same items on the staff pages.

Crawl totals: cli-053 91 controls at 1440 and 91 at 390; cli-016 110 and 110; cli-099 79 and 79; cli-066 101 and 101. **Zero** console or page errors, **zero** sideways scroll, **zero** buttons or links under 44 px. The only banned-word hit was "Dha" from "Abu Dhabi" (false positive). cli-001 crawls are not counted; they only show the sign-in refusal.

## cli-053 Faisal Barakat (household head)

| # | Step | What happened | Verdict |
|---|---|---|---|
| 1 | Home, 1440 and 390 | "Welcome, Faisal Barakat". 2 policies, 1 payment due (INV-2026-00090, past due, AED 26,061.00), 1 open claim (child's medical). Only own household. | OK |
| 2 | My cover: Najma Enhanced Care | Benefits, limits, 4 digital cards for the household, waiting periods, T&C ("SAMPLE - fictional"). Amounts masked by "Hide amounts". | OK |
| 3 | My cover: medical network | "Standard network" matches Enhanced Care (standard tier). 11 sample places, emirate and specialty filters. | OK |
| 4 | My cover: garages near me | Motor policy shows agency repair, Oryx Demo Agency, Abu Dhabi. | OK |
| 5 | Claims: motor accident (full) | Policy and vehicle, excess AED 1,000 "to be confirmed", photos, report, "Repair my car", Submit. Result "Claim submitted. Your handler checks it today." | Wording OK. **Figure wrong: "Claimed AED 0.00"** (issue 3) |
| 6 | Claims: medical bill (full) | Policy, who was treated (4 household names), date, amount AED 1,850, bill checkbox. Result "Claim submitted. Your handler checks it today." | OK |
| 7 | Claims: claim status | CLM-2026-0035 "Being reviewed", "The insurer's health administrator is looking at it." | OK |
| 8 | Payments: pay by link | Demo link shown, labelled "Demo", options Card, Wallet, Instalments. | OK |
| 9 | Payments: Card | Records AED 26,061.00 in one tap, "Thank you. Your payment is recorded in this demo." | **Issue 2** (no review step) |
| 10 | Payments: Wallet (fresh run) | Same single-tap full payment. Medical certificate then shows Download PDF. | Issue 2 |
| 11 | Payments: Instalments | **Records AED 8,687.00 on the click**, "Your payment is recorded". Plan rows read Instalment 1 Paid, Instalment 2 unpaid, Instalment 3 Paid, while the invoice still says Past due AED 17,374.00. | **Issue 1** (high) |
| 12 | Payments: receipts | Paid rows are plain text, no receipt control. | **Issue 5** |
| 13 | Documents: motor certificate | Download PDF works. File is `certificate-pol-076.sample.pdf`, text reads "SAMPLE - fictional". | OK |
| 14 | Documents: medical certificate before payment | "Your certificate is ready once the premium is paid." | OK |
| 15 | Documents: medical certificate after payment | Download PDF after wallet or instalment payment. | OK |
| 16 | Messages: send to handler | "AW6 test" appears in the thread. | OK |
| 17 | Profile | Household members with roles and phone. "Demo: this is a sample client app with fictional data." | OK |
| 18 | Staff check (gm, same session) | MC-0001 in Motor claims, CLM-APP-0001 in Medical claims, INV-2026-00090 "Paid" in Premiums. | OK |

## cli-001 Harbour Demo Logistics LLC (company): not walkable

| # | Step | What happened | Verdict |
|---|---|---|---|
| 1 | Open the app as `client:cli-001` | Staff sign-in screen ("Sign in to Sahra Demo Insurance Brokers"). | **Blocked** (issue 4) |
| 2 | Each client route | "This page is not part of your account". No company data reached. | Expected refusal, but the company cannot reach its page |
| 3 | Sign-in list | Only Faisal Barakat under Clients, plus "The board, Dr. Sultan Al Owais, read only". | Issue 4, issue 8 |

## cli-016 Mazen Farouk (household; replacement for the company)

| # | Step | What happened | Verdict |
|---|---|---|---|
| 1 | Home | "Welcome, Mazen Farouk", household policies only. | OK |
| 2 | My cover: Premier Care | "Premier network", co-pay 0%, 4 digital cards for the household. | OK (tier matches) |
| 3 | My cover: medical network | Premier network, 11 places. | OK |
| 4 | Claims: motor and medical (full, both sent) | MC-0001 and CLM-APP-0001, both "Claim submitted. Your handler checks it today." Motor shows "Claimed AED 0.00". | Motor wording OK; figure issue 3 |
| 5 | Payments: pay by link, card | Paid the first due invoice INV-2026-00065 (AED 1,638.00) in one tap. | Issue 2 |
| 6 | Messages | Sent message visible in the thread. | OK |
| 7 | Documents | Certificates and schedules, household only. | OK |
| 8 | Staff check (gm) | MC-0001, CLM-APP-0001 and INV-2026-00065 "Paid" all found. | OK |

## cli-099 Nadia Aziz (single, motor only)

| # | Step | What happened | Verdict |
|---|---|---|---|
| 1 | Home | "Renewal due, Ends in 45 days. Motor, comprehensive, NJM-2025-00058M. Ends 11 December 2026. Your account handler will be in touch." | Issue 6 (no action) |
| 2 | My cover | Motor only. No medical network section. "Garages near me" present (Marsa Demo Motors Service, Sharjah). | OK |
| 3 | Claims: medical bill | "You need an active medical policy to claim a medical bill." Button still shown. | OK wording; issue 9 (button) |
| 4 | Claims: motor accident (full) | MC-0001 submitted, "Claim submitted. Your handler checks it today." Shows "Claimed AED 0.00". | Issue 3 |
| 5 | Payments | "Nothing is due." Paid INV-2026-00058 by card. No pay control shown. | OK |
| 6 | Documents | Insurance certificate Download PDF (paid). Schedule. | OK |
| 7 | Messages | Sent message visible. | OK |
| 8 | Profile | "Nadia Aziz client · Sharjah" | Issue 10 (role word) |
| 9 | Staff check (gm) | MC-0001 in Motor claims; INV-2026-00058 "Paid" in Premiums. Medical check n/a, no medical policy. | OK |

## Top 10 to fix before the demo

1. **Instalments records a payment on the click (high).** cli-053: clicking Instalments after Pay by link posts AED 8,687.00 at once ("Your payment is recorded"). The plan rows show Instalment 1 and 3 Paid (5,791.33 and 5,791.34) while the invoice is still Past due AED 17,374.00. The numbers do not reconcile. Show the plan without paying, record only on confirm, and make the instalment statuses add up to the amount paid.
2. **Card and Wallet settle the whole overdue invoice in one tap (high).** cli-053 pays AED 26,061.00 with no amount review and no confirm step. Add a confirm screen showing the amount and "Demo: nothing is charged". Keep "Your payment is recorded in this demo" after confirm.
3. **Motor claims show "Claimed AED 0.00" (high).** The motor form asks for no amount, so the figure is a fake zero on the client claim list and the staff list. Show "Amount to be confirmed" or hide the figure for motor claims.
4. **Company clients cannot sign in (high for a company demo).** Sign-in offers household heads only. `client:cli-001` shows the staff sign-in and "This page is not part of your account". Either add a company contact sign-in or do not demo a company as the client.
5. **No receipts on paid rows (medium).** The brief asks for receipts. Paid rows are plain text. Add a Receipt download to each paid row.
6. **No quotation or renewal action in the client app (medium).** The brief has the client accept a quotation. No quotation surface exists in the client app. For cli-099, "Renewal due" has no action, only "Your account handler will be in touch".
7. **Motor claim copy (low-medium).** "Demo: the claims link, the police report reader and the messages are simulated" reads oddly. Use "Demo: the claim, the police report reader and messages are simulated with sample data".
8. **Sign-in "Clients" list includes a company board entry (low-medium).** "The board, Dr. Sultan Al Owais, Company status, read only" sits under the Clients heading. Move it under staff or relabel it.
9. **Medical bill button for motor-only clients (low).** cli-099 sees a Medical bill button that leads to "You need an active medical policy to claim a medical bill." Hide the button, or keep it and show the reason beside it.
10. **Role word on the client's own profile (low).** cli-099's profile shows "client" as her role. Remove it on the client's own profile.

## Checked and fine

- Only the client's own household or single person appears; no other client's names, no commission, no staff other than "Your handler".
- Medical network tier matches the plan: Enhanced Care shows standard, Premier Care shows premier.
- The medical certificate shows "ready once the premium is paid" before payment and Download PDF after a wallet or first-instalment payment (BROKER-STATES rule).
- Claim wording "Claim submitted. Your handler checks it today." is used for submitted claims; "Being reviewed" with "The insurer's health administrator is looking at it." for insurer-reviewing. No "approved" anywhere on client pages.
- "Demo:" labels on simulated parts (payment links, claims, messages, documents, network).
- No sideways scroll at 390 or 1440 on any client page. Every visible button and link is at least 44 px tall on all four client crawls. The claim, payment and message forms were measured at 390 for cli-053: the only control under 44 px was the bill checkbox, whose 44 px label is the tap target.
- Staff check: for each client, the submitted motor claim, the medical claim where one exists, and the paid invoice appear on the gm pages (one of each checked per client).

## Not covered

- Sign out (skipped, ends the session).
- Quotation acceptance (no surface found in the client app).
- The pre-sign-in screen at 390 (not measured).
