STATUS: DONE

Checked against claude/broker-int bff512c52

# Demo script: one day at Sahra Demo Insurance Brokers

For the owner, to follow live. About 24 minutes. Refreshed on 7 December
2026 by walking every step again with Playwright on the current build
(branch `claude/broker-int`), as each seat, at desktop width. Every
figure below was read off the screen during that run.

The demo's "today" is **Tuesday 27 October 2026**, clock 10:00. If the
Home date reads anything else, stop and tell the controller.

## Before you start (not in the 24 minutes)

1. **Use a fresh private window.** The demo keeps every click you make
   in that browser. If you rehearse and then demo in the same window,
   the figures will have moved (see "Figures that move" below).
2. Open the site with `?tenant=sahra` after the address if the first
   screen says anything other than **Sahra Demo Insurance Brokers**.
3. **Addresses.** Every address below goes after the site address, for
   example `https://<site>/#/broker/clients`. Type it, or paste it.
4. **Switching seat.** Top right, press your name, then pick under
   "Demo: switch person" or "Demo: switch to a seat". The ones you need:

| Seat | Person (menu) | Used for |
|---|---|---|
| Principal broker | Yousef Al Hammadi | Almost everything |
| Back office | George Haddad (Finance officer), under "Demo: switch to a seat" | Commission |
| Client | Client: Faisal Barakat (`cli-053`) | The client's app |

   Sign in as the principal broker to start. On the sign-in page the
   button reads "Sign in as Yousef Al Hammadi"; for the back office it
   reads "Sign in as George Haddad".
5. Say once, at the start: **"This is a demo with fictional data. Every
   insurer, client and figure is invented, and the connections to
   insurers, WhatsApp and payments are simulated."** Every page also
   says so in one plain line.

## Timing

| Part | Minutes |
|---|---|
| 1 Home | 1.5 |
| 2 Renewals | 1.5 |
| 3 Client 360 | 2.5 |
| 4 Quotation builder | 3.5 |
| 5 Bind, invoice, payment link, certificate, app invite | 3 |
| 6 Motor claim and the claims desk | 3.5 |
| 7 Medical pre-authorisation | 0.5 |
| 8 Group medical | 1.5 |
| 9 Fleet | 0.5 |
| 10 Commission (back office) | 2 |
| 11 Dashboards | 1 |
| 12 Audit and consent | 1 |
| 13 The client's app | 2 |
| Total | 24 |

If you run short of time, drop 9 and the dashboards tabs in 11.

Wording: the product never says "approved". Say **"pre-authorisation"**,
**"accepted"**, **"placed"**, **"issued"**.

---

## 1. Home: what needs attention today (1.5 min)

- **Seat:** Principal broker. **Address:** `#/home`
- **Say:** "This is the principal broker's morning. The book at a
  glance, what is about to renew, and what needs me today."
- **Shows:**
  - Heading line: "7 renewals due in 15 days, 6 clients overdue on
    premium."
  - Book of business: **Policies in force 82** (57 clients); **Annual
    premium in force AED 2,166,369.00** (net of VAT, all insurers).
  - Renewals due: in 15 days **7**; in 30 days **15**; in 45 days **23**.
  - Needs your attention: **Overdue premiums AED 45,659.25** (6 clients,
    6 invoices); **Past the insurer follow-up target 7** (2 motor,
    5 medical); **Mismatches waiting for sign-off 4** (3 statements to
    resolve, 3 ready to sign off); **Cross-sell chances 15**.
  - Below the tiles, "To do" and "Notices" now read as broker work:
    "Chase overdue premiums: 6 clients", "7 claims are past the insurer
    follow-up target", "Sign off commission: 4 mismatches"; notices
    "Renewals due in the next 15 days" and "Insurer statements:
    reconcile first". You may scroll to them.
- **Say:** "Each figure opens the page it is worked out on."
- **Do not open the left-hand "People", "Operations", "Pay" or "Reports"
  entries** (see the "do not click" list). Use "Insurance" and "Home".

## 2. Renewals due at 15, 30 and 45 days (1.5 min)

- **Seat:** Principal broker. **Click:** the "In 45 days" tile, or go
  to `#/broker/renewals`.
- **Say:** "Every policy ending in the next 90 days, with the reminder
  schedule per client and channel. Reminders are simulated."
- **Shows** (the page splits the days into bands, so the numbers differ
  from the Home tiles by design: 8 + 8 + 7 = 23):
  - 45 days to go **8**, AED 464,384.55; 30 days to go **8**,
    AED 399,460.95; 15 days to go **7**, AED 269,455.20; 46 to 90 days
    **11**, AED 239,540.70; **Lapsed 8**, AED 84,213.15.
  - First row: **Maya Zaman**, AED 11,409.30, OFQ-2025-00038H, ends
    4 Dec 2026, 38 days to go. Reminders by email: 45 days before
    (20 Oct) "Sent (simulated)"; 30 days before (4 Nov) "Scheduled";
    15 days before (19 Nov) "Scheduled".
  - **Harbour Demo Logistics LLC**, AED 425,722.50, ends 11 Dec 2026,
    state "Paid: waiting for the producer to issue the renewed policy".
    Its 45-day reminder reads "Due today (simulated)".
  - Motor rows show "Vehicle registration due" beside the policy end,
    for example Nadia Aziz, registration due 2 May 2027.
- **Say:** "Start renewal quotation" is on every row, and opens the
  builder with the policy already filled in.

## 3. Client 360 (2.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/clients/cli-053`
  (Faisal Barakat). Open clients by address, not by searching the name.
- **Say:** "One page for the whole client: household, cover, claims,
  money owed and every message."
- **Shows:**
  - Red banner: "Premium overdue. 1 invoice(s) are overdue." with
    **AED 26,061.00**.
  - Four figures: Live policies **2**; Live premium with VAT
    **AED 27,489.00**; Open claims **1**; Overdue **AED 26,061.00**
    (each overdue figure has "Why this figure").
  - Household: Barakat household (Faisal head, Salma spouse, Dalia and
    Yasmin children; Dalia and Yasmin also beneficiaries).
  - Policies: **NJM-2026-00090H** medical family, Najma Demo Insurance,
    ends 2027-05-11; **OFQ-2026-00084M** motor comprehensive, Ofuq Demo
    Insurance, ends 2027-10-11. Vehicle: Mazda 6 2015, AD Z 9375.
  - Premium invoices: INV-2026-00084 AED 1,428.00 Paid;
    INV-2026-00090 AED 26,061.00 Overdue.
  - Claim **CLM-2026-0035** (Dalia Barakat), "With the TPA for review".
  - Latest messages (5): newest 2026-10-09 08:06 WhatsApp from client,
    "Can you call me tomorrow?". Press "Open the conversation" to show
    the full timeline of calls, SMS, email and WhatsApp
    (`#/broker/comms/client/cli-053`).
  - Consent: marketing **Withdrawn**, call recording **Given**, data
    sharing **Given**. Documents are all marked "SAMPLE - fictional".
- **Cross-sell flag:** go to `#/broker/clients/cli-007` (Olive Demo
  Trading Co). Top banner: **"Has motor cover, no medical cover. Offer
  medical."**
- **Say:** "Fifteen of these show on the Home tile, with the opposite
  case too: medical but no motor."

## 4. Quotation builder (3.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/quotes/new`
- **Say:** "Producers do this every day. Demo: quotes come from a
  sample insurer panel. Each insurer has its own rules and its own
  minimum premium."
- **Clicks and figures:**
  1. Leave Client as "A new prospect" and type a name in the "Prospect's
     name" box, for example "Khalid Demo Prospect". Defaults: Motor,
     comprehensive, saloon, value AED 75,000, year 2024, private, driver
     aged 35, 2 years without a claim, Dubai.
  2. Five sample insurers answer, side by side. Totals with 5% VAT:
     - Ofuq Demo Insurance **AED 1,957.64** ("Lowest price"; premium
       AED 1,864.42; excess AED 1,000.00)
     - Wahat Demo Takaful **AED 2,082.02** (AED 1,982.88;
       excess AED 750.00)
     - Mizan Demo Motor Cover **AED 2,104.57** (AED 2,004.35;
       excess AED 500.00)
     - Najma Demo Insurance **AED 2,126.25** (AED 2,025.00;
       excess AED 500.00)
     - Sadaf Demo Assurance **AED 2,211.30** (AED 2,106.00;
       excess AED 500.00)
     Each shows add-ons as included, priced, or "Not offered".
  3. Press "Add to the quotation" on the top three (Ofuq, Wahat,
     Mizan). Once three are in, every other button reads "Up to three
     options" and a fourth cannot be added.
  4. Tick "Recommended" on **Wahat Demo Takaful**.
  5. Broker fee before VAT: type **150**. Each option then reads:
     Ofuq subtotal AED 2,014.42, VAT AED 100.72, **total AED 2,115.14**;
     Wahat AED 2,132.88, AED 106.64, **AED 2,239.52**; Mizan
     AED 2,154.35, AED 107.72, **AED 2,262.07**.
  6. Press "Issue quotation". You land on `bq-0001`, version 1, "Valid
     until 2026-11-26" (the default 30 days), with "Download PDF". For a
     new prospect it reads "Opportunity: None linked"; do not read that
     out.
  7. Leave "Share by" on WhatsApp and press "Share with the client".
     Message: "Demo: a message with bq-0001 would go to Khalid Demo
     Prospect (prospect) by WhatsApp. Nothing was sent." The status
     becomes "Shared with the client" and the page adds "Shared with
     the client on 2026-10-27; waiting for their answer."
  8. Under "The client chose" pick Wahat Demo Takaful, "Told us by"
     WhatsApp (the list also has "Client app"), press "Record
     acceptance". Status: **Accepted**.
- **Say:** "Editing an issued quotation makes version 2 and keeps
  version 1." (Button: "Make a new version".) Optionally switch Line to
  Medical: five insurers again, Essential Care for one adult aged
  26 to 35 from **AED 2,270.10** (Ofuq, "Lowest price") up to Hayat
  AED 2,463.30 and beyond.
- **New:** an accepted quotation now reaches the next step. Open
  `#/crm/issue`: "Accepted, ready to place" was 5 and is now **6**, and
  the last card reads "Khalid Demo Prospect: Motor". You can place that
  one, or use Priya Mansoor as scripted below.
- **Optional, with an existing client:** `#/broker/quotes/new?client=cli-053`
  (Faisal Barakat, 2015 Mazda 6). Sadaf and Ofuq answer "Cannot quote
  this risk: Vehicle is 11 years old" (Sadaf rates up to 10, Ofuq up
  to 8). Wahat is "Lowest price" at **AED 1,491.00**, Najma
  AED 1,575.00, Mizan AED 1,638.00.
- **Careful:** "the client can accept in the app" is **not** true yet.
  Today the broker records acceptance and picks how the client told us
  ("Phone", "In person", "Client app" and so on).

## 5. Bind and issue, invoice, payment link, instalments, certificate, app invite (3 min)

- **Seat:** Principal broker.
- **a. Bind and issue.** **Address:** `#/crm/issue`. **Say:** "The
  accepted quotation goes to the insurer. Demo: no insurer system is
  called." Fresh header counts: Accepted, ready to place **5**; the
  others 0. Cards: Olive Demo Trading Co Q-010, Priya Mansoor Q-011,
  Salma Rahman Q-012, Faisal Mansoor Q-014, Aisha Aziz Q-015. On the
  card **Priya Mansoor: Motor, Q-011** (Premium and fee AED 1,843.00;
  VAT 5% on the total):
  1. In "Placed with" pick **Sadaf Demo Assurance** (the list starts on
     Najma), press "Place with insurer". Shows **AED 1,935.15**, "Sent
     to the insurer, waiting for their reply".
  2. "Record the insurer's cover note (demo)" gives "Cover confirmed by
     the insurer".
  3. "Issue policy number" gives **PN-MOT-2026-0001**, "Premium not
     yet paid".
  4. "Record premium paid (demo)" gives "Premium paid" and two buttons,
     **Certificate (sample)** and **Invoice (sample)**. They appear only
     after payment: say "the certificate waits for the premium".
  Press the buttons on Priya's own card; the first card on the page is
  Olive Demo Trading Co. For a motor card the "Placed with" list shows
  only the five insurers that write motor (no Hayat).
- **b. Premium invoice, payment link, instalments.** **Address:**
  `#/bkprem/invoice/inv-0088` (Anand Iyer, WHT-2026-00088H). **Say:**
  "Payment links are simulated. Clients pay by card, wallet or
  instalments." Total **AED 16,647.75**, Paid AED 0.00, due 9 Nov 2026.
  - "Make a payment link": `https://pay.demo.example/l/001-00088`,
    with Card, Wallet and Instalments buttons.
  - "Set up 4 instalments" (2 and 6 also offered): **AED 4,161.93** on
    9 Nov, 9 Dec, 8 Jan 2027, and **AED 4,161.96** on 7 Feb 2027 (adds to
    16,647.75).
  - Show the plan and stop. Do not pay an instalment on stage (see "do
    not click").
  - Do not use INV-2026-00090 here: it changes the Home figures.
- **c. App invite.** **Address:** `#/broker-access/clients`. **Say:**
  "After a client has paid, they get the app." Press "Send app invite"
  on **Khalid Nasser (cli-026)**, who shows "Paid": "Invite sent on
  27 October 2026. Waiting for the client to open it." Press "Open the
  invite link (demo)": "Set up your app account. Hello Khalid Nasser."
  Step 1 of 2, choose a password ("Demo: the password is not saved
  anywhere"). Mazen Farouk (the old example) now reads "Premium
  overdue. Not offered yet", which is the rule working: say so if you
  pass it. Faisal Barakat (cli-053) already shows "Signed in to the
  app".

## 6. A motor claim, start to insurer (3.5 min)

- **Seat:** Principal broker.
- **a. Smart intake.** **Address:** `#/broker/motorclaims/intake`. Pick
  policy **OFQ-2026-00035M: Dalia Malik**, then "Start the claim".
  **Say:** "On a phone, the client does this from a WhatsApp link.
  Demo: the claim link and the report reader are simulated."
  - "What your policy says": **Agency repair**; **Excess AED 1,000.00**,
    "Excess to be confirmed. The excess applies only if you are at
    fault"; "A replacement car is covered. Roadside help is not
    covered."
  - "Read the sample report": accident date **2026-10-27**, report
    number **DEMO-AR-2026-9001**, plate **AD S 9749**, fault slip
    colour **red**. Press the four "Confirm" buttons. The three colour
    meanings on screen are labelled "Placeholder... to be confirmed by
    the owner": do not read them out (see "do not click").
  - Guided photos: "Add photo" six times (front, rear, left, right,
    damaged area close up, odometer), each time-stamped. Banner: "All
    six photos are in."
  - "What do you need?" **Repair my car**, then "Submit the claim".
- **b. Garage repair tracker.** Lands on **Motor claim MC-0001**: now
  reads **"Excess applies. You pay the excess of AED 1,000.00"** (red
  slip means at fault). Agency workshops near Abu Dhabi: "Layla Demo
  Motors Agency Workshop, 10 km" and "Oryx Demo Motors Agency Service,
  11 km". "Choose this garage", then "Ask for a recovery truck" or a
  slot (28 Oct 09:00 and 14:00, 29 Oct 10:30, 30 Oct 08:30). Press
  "Move to Surveyor inspection", then "Repair order (LPO) issued": each
  step adds a simulated WhatsApp to the client under "Messages sent".
  Other routes you can name without clicking: **cash reimbursement**
  (CLM-2026-0012 to 0019) and **total loss** (CLM-2026-0020 to 0025),
  all in the list at `#/broker/motorclaims/claims` (25 motor claims,
  26 with yours).
- **New:** the claim you just made now counts on the claims desk too:
  `#/broker-claimdesk/board` reads "44 in the list" and "Open claims:
  29" (it reads 43 and 28 before your claim). For the insurer side,
  use the next step.
- **c. Dispatch to the insurer, inbox, timers.** Use the claims desk:
  - `#/broker-claimdesk/claim/clm-011` (CLM-2026-0011, Sara Barakat,
    AED 16,800.00, Ofuq): status "Not timed", target "None". Open tab
    **Send to the insurer**. Shows the notification to "Rania Demo,
    claims@ofuq.demo.example", subject "Claim notification
    CLM-2026-0011: OFQ-2026-00095M", attachments police report,
    licence, registration card, and "Photos, 3 of 6 guided shots:
    Missing". Press "Send without 1 missing". The claim turns **On
    time**, target **29 October 2026, 10:00**.
  - `#/broker-claimdesk/inbox`: **To file (3)**, **Matched to a claim
    (39)**; for example "Claim registered MZN-CLM-00925", matched to
    CLM-2026-0025.
  - `#/broker-claimdesk/board`, button **To call (7)** (Open claims 28,
    To send 6): red dots on **CLM-2026-0009** (Reem Khoury, Wahat,
    repair order target 23 Oct 18:00) and **CLM-2026-0010** (Palm Demo
    Dental Group, register target 26 Oct 12:00); the other five are
    medical claims, matching Home's "2 motor, 5 medical". Open
    CLM-2026-0010, tab **Follow-up**: "Send follow-up" then "Log a
    call" gives "27 October 2026, 10:00: Called Wahat Demo Takaful
    about CLM-2026-0010."
  - `#/broker-claimdesk/settings`: targets are the broker's own
    settings: 24 hours to register, 48 to issue a repair order, 72 to
    decide a medical claim (Sadaf 96, Hayat 48).
- **Say:** "Targets are our own settings, not promises to anyone."

## 7. Medical pre-authorisation (0.5 min)

- **Seat:** Principal broker. **Address:** `#/broker-medical-claims`
  (18 claims), open **CLM-2026-0043**.
- **Shows:** Pre-authorisation, Salma Darwish, Sand Demo Catering LLC,
  Hamra Demo Clinic, Nabd Demo Health Administration (insurer Hayat
  Demo Health Cover), **Claimed AED 43,300.00**, "Being reviewed",
  filed 25 September 2026. Line to read to the client: "The
  administrator is reviewing your claim." It states the status only,
  not a payment date. Follow-up log: chase on 31 October 2026.
- **Say:** "Also in the list: CLM-2026-0039, Sara Aziz, AED 47,600.00,
  'Pre-authorisation given'." This page tracks; it does not create a
  request.

## 8. Group medical with pro-rata endorsement (1.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/group-medical`
  (6 companies), then **Harbour Demo Logistics LLC** (`.../cli-001`).
  The list column "Changes this month" now reads a real count (Harbour
  4).
- **Shows:** Najma Demo Insurance, Enhanced Care, **73 members**
  (40 employees + 33 dependants), **annual premium AED 403,410.00**,
  cover ends **11 December 2026**; 75 people in the census, 2 left.
  Visa end dates are shown per member.
- **Clicks:** tab "Add or remove a member"
  (`#/broker/group-medical/cli-001/add`). Name "Layla Demo Joiner", date
  of birth 1995-03-15, Emirates ID 784-1995-1234567-1, visa ends
  2028-01-31 ("Cover starts" is already 2026-10-27), press "Work out
  and record the endorsement". The page stays put: press tab
  "Endorsements" (5 rows now): "New joiner: Layla Demo Joiner",
  "Requested", "Waiting for the account handler", **AED 652.39**. Press
  "Why this figure":
  - Annual premium for the age band **AED 4,930.00**
  - Days of cover left in the policy year **46** of 365
  - Pro-rata premium **AED 621.32**; VAT 5% **AED 31.07**; endorsement
    total **AED 652.39**. "Each step rounds to the fils, half up."
- **Say:** "Leavers work the other way: a credit." Existing example:
  Leaver Reem Sabbagh, **-AED 723.29**, sent to the insurer (demo).
- **Stop there.** "Send to the insurer", the insurer's reply and "Raise
  the charge" all work as steps, but a raised charge does not reach the
  premium book (see "do not click").

## 9. Fleet with multi-car discount (0.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/fleets` (18), then
  `#/broker-fleets/company%3Acli-001` (Harbour Demo Logistics LLC).
- **Shows:** 20 vehicles, motor premium **AED 37,911.00**, **10%
  multi-car discount at renewal, AED 3,791.10**. Family example:
  Barakat household, 3 vehicles, AED 11,344.00, 8%.
- **Say:** "Start fleet renewal" renews the lot in one step. It records
  the start of a renewal ("Renewal started on 2026-10-27, Take back").
  It does not make a quotation.

## 10. Commission reconciliation and producer splits (2 min)

- **Seat:** switch to **Back office: George Haddad**. His Home reads
  "6 premiums are overdue, 6 insurer statements wait to reconcile":
  premiums due **AED 115,810.93** (19 invoices), overdue
  **AED 45,659.25** (6 clients, 6 invoices), 4 mismatches to resolve.
  His to-do list shows "Chase overdue premiums: 6 clients".
- **Address:** `#/broker/commissions/overview` ("Commission from
  insurers", October 2026). **Shows:** commission received
  **AED 12,315.18**; all insurers expected AED 12,304.38, difference
  **-AED 10.80**; signed off 0 of 6; 4 lines to resolve. Hayat expected
  AED 1,099.02, received AED 1,802.82 (**-AED 703.80**); Najma
  AED 1,273.70 against AED 811.55 (**+AED 462.15**); Sadaf AED 7,293.08
  against AED 7,062.23 (**+AED 230.85**). Mizan, Ofuq, Wahat match.
- **Statement:** `#/broker/commissions/statements`, open **Najma Demo
  Insurance** (2 to resolve; "Sign off" is greyed until both are
  resolved):
  - NJM-2026-00029M clawback differs: expected **-AED 153.69**,
    statement **-AED 197.52**, difference **+AED 43.83**. Press
    "Dispute with the insurer" (the first button on this line).
  - NJM-2026-00050M not on the statement: expected **AED 418.32**,
    statement AED 0.00. Press "Ask the insurer to pay" (the first
    button on this line).
  - The status turns "Ready to sign off". Press "Sign off": "Signed off
    on 27 October 2026." Drafts to the insurer are labelled "Demo, not
    sent". Overview then reads 1 of 6; Home reads "5 insurer statements
    wait to reconcile" and 2 mismatches.
- **Splits:** `#/broker/commissions/splits`. Paid out **AED 11,611.38**:
  Producer PR-01 **AED 2,363.64** (15 lines), PR-02 AED 1,830.50,
  PR-03 AED 1,611.59, Account handler AH-01 AED 814.00, AH-02
  AED 927.71, Agency AED 4,063.94.
- **VAT:** `#/broker/commissions/vat`. Commission net AED 12,304.38
  plus fees AED 100.00 gives income AED 12,404.38; **VAT at 5%
  AED 620.22**; with VAT AED 13,024.60, then the month's journal lines.
- **Say:** "Statements here are sample data. Nothing is sent to an
  insurer and nothing is paid from here." If asked who signs off: in
  this demo the back office can, and the Home notice says the principal
  broker signs off; do not make a point of it.

## 11. Dashboards (1 min)

- **Seat:** switch back to Principal broker. **Address:**
  `#/broker/insights`.
- **Shows:** four tiles: In-force premium **AED 2,166,369.00** (82
  policies); New business, last 12 months **AED 2,034,872.00** (65 new
  policies written); Retention **73.3%** (22 renewed, 8 lapsed); Past due
  **AED 45,659.25** (6 invoices, the same as Home). Book tab, by line:
  group medical 6 policies AED 1,610,418.00 (74.3%), individual and
  family medical 25, AED 370,313.00 (17.1%), motor 51,
  AED 185,638.00 (8.6%). By insurer, Najma first: AED 858,431.00
  (39.6%).
- **Tabs to open** (press the tab row, not the tile): Insurers (Najma
  No. 1, commission earned AED 70,790.06; Sadaf claims against premium
  70.1%); Retention (motor 11 renewed, 5 lapsed, 68.8%; group medical
  "None yet"); Cash flow (motor billed AED 219,100.56); Lead scores
  (Joanna Mansoor, medical, AED 52,147.00, **71/100 High**); Renewal risk
  (top row HYT-2026-00043H, Joanna Zaman, AED 9,710.00, **26/80
  Medium**); Cross-sell (Saif Khoury, medical no motor, AED 32,079.00).
- **Say:** "The scores are plain sample rules, not a statistical model."
  The "against a year ago" tile is gone. The sentence under the monthly
  table about a short history is still there; skip it.

## 12. Audit and consent (1 min)

- **Seat:** Principal broker. **Address:** `#/broker/compliance/activity`.
- **Shows:** Activity, 200 lines, newest first, each with date, client
  and who; for example 2026-10-26 "Emirates ID on file", Amira Hashmi,
  AH-02. Tab **Consent** (120 clients): each client's latest answer for
  marketing, call recording, data sharing; a change of mind is a new
  line and the old one stays. Tab **Documents** (409): **12 expired**,
  **50 expire soon** (within 60 days). Tab **Sign-in**: second step
  On for principal broker, sales team manager and "Producer or account
  handler" (the table also lists HR and IT as Off; do not read those).
- **Say:** "The product keeps the trail and the consent record. It
  tracks dates; it does not decide anything for you." The Sign-in tab
  shows the rule only; the sign-in screen itself does not ask for the
  second step in this demo.
- **Optional:** `#/broker/docs/scan`: choose "Vehicle registration
  card", client **Daniel Malik**, vehicle "AD J 5359, Hyundai Sonata",
  "Scan sample". Plate AD J 5359, Hyundai Sonata 2019, white, expiry
  2026-10-07; each field marked Sure or Check (colour and registered
  owner are "Check"); tick "I have checked this" on each, then "File on
  the client's record" (Filed documents: 1).

## 13. The client's app (2 min)

- **Seat:** switch to **Client** (Faisal Barakat). **Address:** `#/client`
- **Say:** "The broker's own clients get an app: only client buttons."
- **Shows:**
  - Home: "Welcome, Faisal Barakat". Policies in force **2**, Payments
    due **1**, Open claims **1**, Needs your attention **2**. "Payment
    due, Past due, **AED 26,061.00**, INV-2026-00090, due 8 June 2026".
    "Open claim, Being reviewed, CLM-2026-0035, Dalia Barakat: The
    insurer's health administrator is looking at it."
  - **My cover** (`#/client/cover`): Comprehensive, Ofuq Demo Insurance,
    OFQ-2026-00084M, 12 October 2026 to 11 October 2027, yearly cost with
    VAT **AED 1,428.00**; agreed vehicle value AED 31,500.00; excess
    AED 1,000.00; Agency repair; add-ons priced; digital insurance card
    for the 2015 Mazda 6, AD Z 9375; "Terms and conditions" labelled
    "SAMPLE - fictional".
  - **My network** (same page): Medical network, 11 places, for example
    "Nakhla Demo Hospital, Direct billing, Hospital, Dubai", and
    garages near me: "Oryx Demo Agency Service, Abu Dhabi, about 14 km".
  - **Claims** (`#/client/claims`): Medical reimbursement, Being
    reviewed, CLM-2026-0035, Najma, filed 18 August 2026, **Claimed
    AED 3,260.00**.
- **New: the client starts a motor claim.** On Claims press "Motor
  accident": the policy and vehicle ("2015 Mazda 6, AD Z 9375") and the
  policy rules show. Type what happened and where, "Save what happened",
  "Read the sample report" (each field says "Your handler will
  confirm"), "Add photo" six times, pick "Repair my car", "Submit the
  claim": "Claim submitted. Your handler checks it today. Your claim
  number is MC-0001." The staff side then lists it as "Submitted by the
  client". Do not read the "Claimed AED 0.00" on the new row.
- **New: the client pays by link.** **Payments** (`#/client/payments`):
  "Pay by link" shows "Demo: payment links. Pay by card, wallet or
  instalments.", the link `https://pay.demo.example/p/01400090` and the
  three buttons. Press **Card**: "Thank you. Your payment is recorded in
  this demo." INV-2026-00090 moves to Paid ("Card, 27 October 2026"),
  Due reads 0, and it stays after a reload. The back office sees it:
  overdue falls from AED 45,659.25 to **AED 19,598.25, 5 clients**. Do
  this last, because it moves the Home figures.
- **Documents** (`#/client/documents`): two certificates and two policy
  schedules, "Download PDF", all samples. The medical certificate reads
  "Your certificate is ready once the premium is paid."
- **Close:** "That is a day at a broker: find the risk, quote it, place
  it, collect the premium, handle the claim, reconcile the insurers, and
  give the client their own app."

---

## If asked

- **"Is this real data?"** No. It is a demo with fictional data: every
  insurer, health administrator, hospital, garage, client and figure is
  invented.
- **"Does it connect to insurers, WhatsApp, payments or scanning?"**
  Not in the demo. Those are simulated and each page says so in a line,
  for example "Demo: quotes come from the sample insurer panel".
- **"Can my client accept a quotation in the app?"** Not yet. The broker
  records the acceptance, including "Client app" as how the client told
  us. Do not promise a date.
- **"When will it be ready, and what will it cost?"** Do not give dates
  or prices. Say you will follow up after the demo.
- **"Is it compliant?"** Never claim compliance, certification or
  acceptance by any authority. Say: "It tracks deadlines, consent and an
  audit trail. Your own compliance team decides what is required."
- **"Can it follow visa-linked medical cover?"** It shows visa end dates
  and cover end dates per member, so you can act in good time. Do not
  name any authority or fines.
- **"Fault colours?"** The meanings on screen are placeholders to be
  confirmed. Say they will be set to your own meanings.
- **"Arabic?"** Parked. The Arabic switch shows English on these pages.

## Figures that move (rehearse in a separate window)

Every click is kept in the browser. If you press them, these change:

- Client pays INV-2026-00090 in the app, or pay or set up instalments on
  it from the back office: Home overdue goes from **AED 45,659.25,
  6 clients** to **AED 19,598.25, 5 clients**.
- Sign off Najma: "Statements signed off" goes from 0 of 6 to 1 of 6;
  Home statements to reconcile 6 to 5, mismatches 4 to 2.
- Accept a new quotation: "Accepted, ready to place" goes from 5 to 6.
- Place Priya Mansoor: the header counts move one stage along.
- Each new quotation takes the next number (`bq-0001`, `bq-0002`).
- Each motor claim takes the next number (`MC-0001`, `MC-0002`) and the
  desk goes from 43 to 44 claims, 28 to 29 open.
- Send CLM-2026-0011 to the insurer: it moves from "Not timed" to "On
  time".

## Do not click (still awkward on this build)

Each was checked again on 7 December 2026. Items fixed since the last
version are gone from this list.

1. **Left-hand navigation: People, Operations, Pay, Reports**
   (`#/people`, `#/time-off`, `#/pay-run/review`, `#/reports`). They are
   still the payroll and HR pages for the staff ("Review October pay",
   "Request time off", "Ask for a report"), not a broker's work. Use
   "Insurance" and "Home".
2. **Sign-in page and seat menu, other seats.** They still list the HR
   manager, IT manager, "People who are leaving" (Daniel Whitfield),
   PRO coordinator, Office administrator, Branch manager, Auditor and
   more. Use only Principal broker, Sales team manager, Account handler,
   Finance officer, Accountant, Client. The IT manager is called Anand
   Iyer, the same as the client on invoice inv-0088: do not point at
   the sign-in page while you show that invoice.
3. **Fault colour meanings** on the intake read "Placeholder: ... (to be
   confirmed by the owner)". Do not read them out.
4. **Instalments after a payment** (`#/bkprem/invoice/inv-0088`). Set up
   the plan and show it, but do not pay instalment 1: the plan is
   rebuilt (4,161.93 becomes 3,121.45 on all four, the paid one too)
   while the receipt says AED 4,161.93. Likewise the status pill reads
   "Open" even when part or fully paid.
5. **Premium invoice INV-2026-00090** (`#/bkprem/invoice/inv-0090`):
   make the payment link and read it, but do not set up instalments or
   record payment from the back office (the Home figures move). The
   client's own payment in part 13 is the one to do, last.
6. **Group medical: "Raise the charge"** (`.../cli-001/endorsements`).
   It says "Charge invoiced" but Premiums due (AED 115,810.93, 19
   invoices), the premium book (127 invoices) and Home do not change.
   Do not say the endorsement reaches the accounts.
7. **Opportunity "None linked"** on a quotation for a new prospect
   (`bq-0001`). Acceptance does reach Bind and issue now, but the page
   still shows "None linked". Do not read that line.
8. **The new motor claim on the client side:** the client's Home still
   reads "Open claims 1" and the new row says "Claimed AED 0.00". Do not
   read either.
9. **Odd dates on the claims desk "To call" list:** the five medical
   claims have targets in March, April, August and October 2026 (months
   late, for example CLM-2026-0026 on 30 March 2026). Mention only the
   two motor claims.
10. **Commission buttons:** every mismatched line still offers four
    buttons (dispute, ask to pay, accept their figure, hold). Press the
    one named in this script. After the first resolution the text reads
    "1 lines need a step"; do not read it aloud. On Hayat's unknown
    policy, "Ask the insurer to pay" makes no sense (the insurer overpaid);
    stay on Najma.
11. **Dates written two ways:** the client page shows "Due 2026-11-09"
    where other pages say "9 November 2026". Do not read dates from the
    client page aloud.
12. **Two Khoury households** in the fleets list (both "Khoury household").
    Open the fleet by address as scripted.
13. **CRM pages** (`#/crm/pipeline` and its tabs): the heading now
    reads "Opportunities by stage", but the page was not walked beyond
    that heading in this refresh. Use `#/crm/issue` only.
