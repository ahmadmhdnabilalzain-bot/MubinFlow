STATUS: DONE (live site walked 8 December 2026)

# Demo script: Sahra Demo Insurance Brokers, MubinFlow broker edition

For the presenter. About 29 minutes on the main path, plus a 5-minute
version at the end. Every figure, count and name below was read off the
LIVE site (https://hr-payroll-demo-site-223y.onrender.com, the commit in
`HANDOVER.md` 4.5) on 8 December 2026 with Playwright at 1440 x 900. The
key customer moments were also opened at 390 x 844: no sideways scroll on
the start screen, the app, the assistant, or the motor, home and property
quote pages. The tab's date is **Tuesday 27 October 2026**.

This replaces the earlier script (written before the home and property
lines, the new start screen wording and the pay-run changes). The older
long walk is kept as `DEMO-SCRIPT-ONE-DAY.md`; its figures belong to an
older state, so do not mix the two.

Say once, at the start: **"This is a demo with fictional data. Every
person, company and insurer is invented and marked Demo. The insurers,
WhatsApp, card payment and document reader are simulated."**

Words to use: "chosen", "accepted", "issued", "signed off", "released".
Never say "approved". Make no promises about live features: say "in the
live product" and stop there.

---

## Before you start (not in the 29 minutes)

1. Open ONE fresh private window and keep it for the whole run. The demo
   keeps your clicks in that tab, so the online sales you make in act 3
   appear for the brokerage in acts 5 and 6. A reload keeps them; a new
   private window starts clean.
2. Open the plain address. You must see "Sahra Demo Insurance Brokers" and
   three doors. If you see a bank sign-in, add `?tenant=sahra`.
3. Changing person: top bar **Switch view** (client and company screens;
   it sits next to **Sign out**). On a staff screen, click your name at the
   top right ("Signed in as ...") and choose **Switch view**. Both lead to
   the start screen. After you sign in again the app may open on the last
   page: press **Home**, or type `#/home` after the address.
4. Close the **Ask** panel before you switch person.
5. Typing an address: only the part after `#` matters, for example
   `#/crm/leads`. It does not reload, so your clicks stay.
6. Dates are typed as day/month/year, for example `09/03/1994`.

## Timing

| Act | What | Min |
|---|---|---|
| 1 | Start screen and the three doors | 1 |
| 2 | Client: Faisal Barakat's app and the assistant | 3.5 |
| 3 | Online sales: motor, health, home | 8 |
| 4 | Company: Noura Al Ketbi, and a property request | 4.5 |
| 5 | Brokerage: manager, salesperson, quotation, renewals, claims, property | 7 |
| 6 | Back office: premiums, commission, VAT, pay run | 5.5 |
| 7 | The bank, one line (optional) | 0.5 |

If you run short, cut in this order: the health sale in act 3, the vehicle
and message in act 4, the commission statements in act 6, the renewals in
act 5.

---

## Act 1. The start screen and the three doors (1 min)

- **Open:** the plain address.
- **Click:** nothing yet. Point at the screen.
- **See:** "Sahra Demo Insurance Brokers", "Choose who you are to see the
  app as they see it.", and three doors: **I am a client** (Individuals
  and families: cars and health cover), **I am a company** (A company
  insuring its staff and its cars), **I work at the brokerage** (The
  broker's team: sales, claims and money). Foot line: "Demo: one set of
  data; each seat sees what its role allows."
- **Say:** "One system, three doors. A client, a company and the broker's
  own team all work on the same data. What the client does, the broker
  sees."
- **Notice:** each door lists real seats, not a log-in form. The client
  door also has "New visitor, no policy yet" with three quote buttons;
  the company door has "Quote company vehicles", "Quote staff medical
  cover" and "Quote property".

## Act 2. The client: Faisal Barakat (3.5 min)

**Sign in:** **I am a client**, then **Faisal Barakat** ("A family: cars
and family health cover").

1. **Home.** "Welcome, Faisal Barakat". Policies in force **3**, Payments
   due **1**, Open claims **1**. Payment due: "Past due, AED 26,061.00,
   INV-2026-00090, due 8 June 2026". Three policies: Motor, comprehensive
   (Ofuq Demo Insurance, OFQ-2026-00084M, until 11 October 2027); Medical,
   family (Najma Demo Insurance, NJM-2026-00090H, until 11 May 2027); Home
   insurance (Najma Demo Insurance, NJM-2026-70005P, until 12 October
   2027).
2. **My cover** (top menu), then the tab **Medical, family 090H**. Plan
   Enhanced Care, yearly cost with VAT AED 26,061.00, annual limit per
   person AED 250,000.00, Standard network, outpatient co-pay 10%,
   deductible AED 250.00, maternity AED 15,000.00, dental AED 1,500.00,
   optical AED 500.00, waiting periods 6, 10 and 3 months. Four digital
   cards (Faisal, Salma, Dalia, Yasmin Barakat). Scroll to **My network**:
   Standard network, filters Emirate and Specialty, "11 places".
3. **The assistant.** Press the green **Ask** button (bottom right). The
   panel says "Demo assistant: answers come from this demo's data; the
   live product uses an AI model." Type
   `Which hospitals in Sharjah does my policy cover?` and press **Send**.
   It asks "Which kind of care are you looking for?" ("From your policy
   NJM-2026-00090H, Standard network") with buttons General, Children,
   Maternity, Show all, Try another emirate.
4. Press **Children**. Answer: "1 hospital in Sharjah for children in your
   Standard network: Yasmin Demo Hospital, Sharjah. Hospital, General,
   Maternity, Children. Direct billing. Subject to the policy terms and
   the insurer." Press **Show all on the network page**: My cover opens on
   the medical policy with the network filtered to "1 place, Yasmin Demo
   Hospital, Direct billing".
5. Press **Close** on the panel, then **Sign out**. The start screen comes
   back.
- **Say:** "The client sees cover in plain words, and the assistant answers
  from this family's own policy. It asks one short question first. Today
  it is rule-based and labelled Demo; in the live product it uses an AI
  model."
- **Notice:** the answer names the policy and the network; the follow-up
  buttons; Sign out returns to the start screen (not a staff list).
- **Optional (1 min), documents read with a note:** before signing out,
  **Documents**. Which paper = **Emirates ID**, press the second **Use
  this sample** ("Sample: expired Emirates ID"). The reader shows the
  fields, then an amber "This Emirates ID expired on 3 March 2026. Ask for
  a current one." tagged "Worth checking", and "Notes never stop you. You
  can continue." Press **Save to the file**: "Saved on the file. Worth
  checking: a task was raised for the handler."

## Act 3. Online sales: motor, health, home (8 min)

All three start at the start screen: **I am a client**, then under "New
visitor, no policy yet" the quote button. In real life this is the link in
a WhatsApp or email campaign. No account is needed. Do them in this order
so the policy numbers below match.

### 3a. Motor (3 min), button **Get a motor quote** (`#/get-quote/motor`)

1. **Step 1, About you.** Full name `Omar Demo Customer`, Mobile
   `0501234567`, Email `omar.demo@example.test`, Emirate `Sharjah`,
   **Continue**.
2. **Step 2, Your car.** Press **Upload registration card (front and
   back)**, then **Upload test certificate**. The demo reader fills the
   form: Toyota, Corolla, SE, 2021, Saloon, 4 cylinders, plate DX A 7012,
   chassis SMP9C2L3R4N5T6V70, first registration 14/03/2021, test date
   02/03/2026, car value 59,000 ("Suggested AED 59,000"). Type Date of
   birth `14/05/1990`, Licence issue date `01/06/2010`, Years without a
   claim `3`. **Continue**.
3. **Step 3, Quotes** ("5 insurers. Cheapest first. Prices include 5%
   VAT."), Comprehensive tab:

   | Insurer | Price with VAT | Excess | Included |
   |---|---|---|---|
   | Ofuq Demo Insurance (Lowest price) | AED 1,614.40 | AED 1,000.00 | Agency repair |
   | Wahat Demo Takaful | AED 1,715.94 | AED 750.00 | Roadside help |
   | Mizan Demo Motor Cover | AED 1,735.62 | AED 500.00 | Replacement car |
   | Najma Demo Insurance | AED 1,754.55 | AED 500.00 | Personal accident |
   | Sadaf Demo Assurance | AED 1,821.63 | AED 500.00 | None |

   Press **Choose this quote - Ofuq Demo Insurance**.
4. **Step 4, Review and pay.** Premium AED 1,537.52, VAT at 5% AED 76.88,
   Total to pay AED 1,614.40; both documents marked SAMPLE. Tick **I have
   read the terms**, press **Pay by card (Demo)**, then **Pay AED
   1,614.40**.
5. **Step 5, Done.** "Your policy is issued." Policy **OFQ-2026-90001M**,
   Ofuq Demo Insurance, 27 October 2026 to 26 October 2027, receipt
   RCT-2026-90001, certificate CERT-2026-90001, total AED 1,614.40, with
   downloadable SAMPLE certificate and receipt. Press **Back to start**.
- **Say:** "Five Demo insurers side by side, from a form with no account.
  The payment is simulated: nothing was charged."
- **Notice:** the reader filled the car from the papers; prices come with a
  "Why this price" breakdown.

### 3b. Health (2.5 min), button **Get a health quote** (`#/get-quote/health`)

1. **Who to cover.** Your name `Rania Demo Khalil`, Email
   `rania.demo@example.test`, Phone `0501112233`, Date of birth
   `09/03/1990`, Gender `Female`, Nationality group `Other Arab country`,
   Emirate of your residence visa `Dubai` (already set), Your monthly
   salary `AED 4,001 to AED 12,000 a month`, **See plans**.
2. **Compare plans.** "1 member for Dubai. Prices are yearly, with VAT."
   "15 plans shown", filters for insurer, plan level, area, sort. The
   cheapest are Essential Care: Ofuq Demo Insurance AED 2,862.30, Sadaf
   Demo Assurance AED 2,953.65, Najma Demo Insurance AED 3,045.00. Tick
   **Compare** on those three, press **Compare 3 plans side by side**
   (co-pay 30%, 20%, 20%; pre-existing conditions covered after 9, 3, 6
   months). Press **Choose this plan** under Ofuq's column.
3. **Health declaration.** Five questions; answer **No** to each, then
   **Review and pay**.
4. **Review and pay.** Premium before VAT AED 2,726.00, VAT (5%) AED
   136.30, To pay AED 2,862.30. "You answered No to every question. The
   policy is issued when you pay." Press **Pay AED 2,862.30 (Demo)**.
5. **Done.** "Your policy is issued", policy **PN-MED-2026-0002** (it
   reads 0001 if health is the first sale in the tab), receipt RC-ON-0001,
   a member card marked SAMPLE. Press **Back to start**.
- **Say:** "Health is compared like the big comparison sites: the family
  picks by price, limit, co-pay and network. A yes in the declaration
  sends it to the insurer for review instead of issuing at once."

### 3c. Home, NEW (3.5 min), button **Get a home quote** (`#/get-quote/home`)

1. **About you.** Full name `Hind Demo Saeed`, Email `hind@example.test`,
   Mobile `0509876543`, **Continue**.
2. **Your home.** Address `Villa 12, Palm Demo Community`, Emirate
   `Dubai`, Type of home `Villa`, `I own it`, Size `350`, Year built
   `2018`, tick **Burglar alarm** and **CCTV**, **Continue**.
3. **What to cover.** Tick **Building (rebuild cost)** (suggested AED
   1,750,000). **Home contents** is already ticked: type `280000` in its
   sum insured (suggested AED 280,000). Third-party liability `AED
   250,000`. **Continue**.
4. **Your papers.** Press the first **Use this sample** ("Sample: title
   deed"). The reader shows: Owner Layla Demo Rahman, title deed number
   DEMO-TD-60418, Villa 14, Demo Palms Community, 320 square metres, built
   2017, and the amber note "The name on this title deed (Layla Demo
   Rahman) differs from the name on the form (Hind Demo Saeed)." tagged
   "Worth checking, For the handler", then "Notes never stop you. You can
   continue." Press **Go to the quotes**.
5. **Quotes.** "Villa in Dubai, 350 square metres":
   Ofuq Demo Insurance AED 2,476.30 (Lowest price), Wahat Demo Takaful AED
   2,556.63, Najma Demo Insurance AED 2,934.25, Sadaf Demo Assurance AED
   3,263.30 (Most cover: accidental damage included, highest single-item
   limit AED 10,000, rent and hotel AED 30,000). Each shows excess, limits
   and **Why this price**. Press **Choose this quote** on Sadaf (the last
   card).
6. **Review and pay.** Building AED 1,750,000.00, contents AED 280,000.00,
   liability AED 250,000.00; excess AED 250 (contents) and AED 750
   (building); premium before VAT AED 3,107.90, VAT at 5% AED 155.40,
   Total AED 3,263.30. Tick **I have read the cover and the terms above.**
   and press **Pay AED 3,263.30 (Demo)**.
7. **Done.** "Your home policy is issued." Policy **PN-HOM-2026-0003** (it
   reads 0001 if home is the first sale in the tab), Sadaf Demo Assurance,
   27 October 2026 to 26 October 2027, receipt RC-HM-0001, AED 3,263.30,
   downloads for the schedule and certificate (SAMPLE).
8. **Set up the app.** Press **Set up your app**, type any password twice
   (`DemoPass123`), **Next**, Code `482913` (the page prints it), **Finish
   set-up**, then **Sign in to the app**. "Welcome, Hind Demo Saeed",
   Policies in force **1**. **My cover**: Home, Villa, owner, 350 square
   metres, built 2018, with the sums and excesses above.
- **Say:** "The papers are read, and a name mismatch is a note for the
  handler, never a wall for the customer. Two minutes after paying, the
  client has the policy and the app."
- **Notice:** the note is amber and does not block; the policy number; the
  client now has a seat in the app.
- Then **Switch view** to return to the start screen.

## Act 4. The company: Noura Al Ketbi (4.5 min)

**Sign in:** **I am a company**, then **Noura Al Ketbi** (HR and
Administration Manager, Harbour Demo Logistics LLC).

1. **Overview.** "Welcome, Noura Al Ketbi". Policies in force **2**,
   Invoices due **1**, Open requests **0**, Staff medical claims **0**.
   Medical, group, Enhanced Care (Najma Demo Insurance, NJM-2025-00001H,
   12 December 2025 to 11 December 2026, Renewal due, AED 425,722.50);
   Motor, comprehensive, Fleet comprehensive (NJM-2025-00008M, 20 vehicles,
   AED 39,806.55); "1 property policies". Invoice INV-2026-00098, due 12
   November 2026, AED 498.82.
2. **Group medical** (top menu): Members in cover **73** (Employees 40,
   Dependants 33), names, category and joining date only; "Medical detail
   and claims stay private to each employee."
3. **A joiner.** Press **Request a joiner**: Full name `Layla Demo Hassan`,
   Date of birth `09/03/1994`, Emirates ID `784-1994-1234567-1`, Visa ends
   `30/06/2028`, **Send the request**. "Request sent: Layla Demo Hassan.
   Your account handler checks it today." and "1 joiner waiting".
4. **A vehicle.** **Fleet** (20 vehicles, cover ends 26 December 2026), then
   **Request to add a vehicle**: Make `Toyota`, Model `Hiace`, Year `2026`,
   Value `95000`, Plate `DX K 4401`, **Send the request**: "Add vehicle: DX
   K 4401, Your account handler checks it today, Requested". Back on
   **Overview**, "Your open requests" lists the joiner and the vehicle.
5. **A message.** **Messages**, type `Please confirm the renewal terms for
   our group medical policy.` in "Write to your account handler", **Send**.
   It joins the conversation ("You, App, 27 October 2026"); "Demo: nothing
   was sent. Your handler replies within one working day."
6. **Property, NEW.** **Property** (top menu: the company's own property
   policy, schedule and claim forms), then **Ask for a property
   quotation** (`#/client/request/property`). The company, contact and
   emirate are already filled. Press the first **Use this sample** ("Sample:
   trade licence"): "trade-ok.pdf", Licence number DEMO-TL-204815, expiry
   14 September 2027, with an amber note that the licence expires within
   the policy year. Press the second **Use this sample** ("Sample: location
   and asset schedule, one sum insured missing"): "Filled 3 locations from
   the schedule" (Warehouse 12, Showroom Al Quoz, Warehouse 14), with
   notes "Warehouse 14 has no sum insured" and "appears more than once".
   Type `600000` in **Contents** of Warehouse 14, `Logistics and storage` in
   "What the business does", `2000000` in "Gross profit for a year" and
   `1000000` in "Public liability limit", then **Send the request**: "Thank
   you. We have your request. A broker will prepare the quotation and share
   it with you. Nothing has been sent to an insurer."
   (Without the three extra fields, a line near the button reads "Still
   needed: ..." and nothing is sent.) The same request can start at the
   start screen, company door, **Quote property** (`#/get-quote/property`).
- **Say:** "The company asks for changes and a quotation on its own
  screens. A company contact sees the whole company, never commission or
  an employee's medical detail. Today both contacts of a company see the
  same pages."
- **Notice:** the readers add notes, never blocks; the request is queued
  for a broker, not a price.
- **Then:** **Switch view**.

## Act 5. The brokerage (7 min)

### 5a. Vikram Menon, sales team manager (1.5 min)

**Sign in:** **I work at the brokerage**, then **Vikram Menon** ("Sees the
whole book and assigns leads"). If the screen is not Home, press **Home**.

- **See:** "2 quotations wait for clients, 11 renewals are at risk." The
  tile **New leads to assign 4**: the list "New leads to assign (4)" shows
  **Omar Demo Customer** (motor), **Harbour Demo Logistics LLC: Offices
  and shops property**, **Rania Demo Khalil** and **Hind Demo Saeed**, each
  "Online quote", each with a picker (Jerome Castillo and Aisha Al Muhairi,
  Account handlers; Rakib Uddin, Daniel Whitfield and Nadia Siddiqui,
  Producers) and **Assign**, plus **Share out evenly**. Team pipeline:
  Lead intake 11 (9 before the leads), Risk assessment 8, Insurer
  submission 6, Quote comparison 8, Binding 5, Issued 6.
- **Click:** on the Omar row pick **Aisha Al Muhairi, Account handler**,
  press **Assign**. The tile drops to **3**.
- **Property:** type `#/broker-property` ("Company property"). Requests
  waiting **1**, Open quotations 0, Policies in force **5**, Renewals due
  **2**, Open claims 0. The request: "Harbour Demo Logistics LLC, Offices
  and shops ... 3 locations in Sharjah, Dubai. Total sum insured AED
  7,350,000.00. Covers: Property all risks, Business interruption, Public
  liability." Press **Prepare the quotation**: "Property quotation
  pq-0001", Draft, four Demo insurers rate the same risk: Najma Demo
  Insurance AED 8,808.96, Wahat Demo Takaful AED 8,104.22, Sadaf Demo
  Assurance AED 9,513.70, Ofuq Demo Insurance AED 10,130.05 (each with
  "Why this figure", deductibles, sub-limits, exclusions), a survey choice,
  and risk recommendations such as "Warehouse 12: fit a fire alarm linked
  to a monitored panel." **Stop at the draft**; do not press **Issue the
  quotation**.
- **Say:** "Online buyers and company requests arrive with no owner. The
  manager gives each to a salesperson. A property request becomes a draft
  quotation across four insurers, with a survey flag."
- **Notice:** the company's request carries its sum insured and covers
  straight from the form.

### 5b. Aisha Al Muhairi: only her own book (1.5 min)

**Sign in:** **Switch view**, **I work at the brokerage**, **Aisha Al
Muhairi** (Account handler: "Sees only their own leads and clients").
Press **Home**.

- **See:** "1 quotation waits for your clients, 8 renewals are due in 30
  days." My quotations waiting **1** (10 accepted, cover to place); My
  renewals due in 30 days **8** (13 within 45 days); Client documents
  expiring **29** (14 expired); My clients' open claims **9**; My clients'
  overdue premiums **AED 6,814.50** (2 clients); Messages waiting for a
  reply 27. To do: "New lead: Omar Demo Customer".
- **Leads:** type `#/crm/leads`: "All 3", including **Omar Demo Customer,
  Online quote, Aisha Al Muhairi, 27 October 2026, Working**.
- **Clients:** type `#/broker/clients`: "All clients **62**". (Yousef and
  Vikram see 120, Jerome Castillo 59.)
- **A client that is not hers:** type `#/broker/clients/cli-053`: "Not in
  your book: This client is in Rakib Uddin and Jerome Castillo's book. Ask
  the sales team manager to reassign it."
- **Say:** "A salesperson sees their own leads and clients and what hangs
  off them. The manager reassigns. The principal broker sees everything."
- **Notice:** the refusal page is calm and tells you who to ask.
- **Do not** open Insurance > Premiums, the assistant "Which clients are
  overdue?", or the New quotation Client list as Aisha: see the avoid list.

### 5c. Quotation from several insurers (1.5 min), still Aisha

Type `#/broker/quotes/new`. Client = **A new prospect**, Prospect's name
`Hind Demo Saeed`; leave the defaults (Motor, Comprehensive, Saloon). The
section "2. Compare insurers" lists five:

| Insurer | Total with 5% VAT | Premium | Excess |
|---|---|---|---|
| Ofuq Demo Insurance (Lowest price) | AED 1,957.64 | AED 1,864.42 | AED 1,000.00 |
| Wahat Demo Takaful | AED 2,082.02 | AED 1,982.88 | AED 750.00 |
| Mizan Demo Motor Cover | AED 2,104.57 | AED 2,004.35 | AED 500.00 |
| Najma Demo Insurance | AED 2,126.25 | AED 2,025.00 | AED 500.00 |
| Sadaf Demo Assurance | AED 2,211.30 | AED 2,106.00 | AED 500.00 |

Press **Add to the quotation** on Ofuq, then on Wahat (it is the first card
still offering **Add to the quotation**), then **Issue quotation**:
"Quotation bq-0001, version 1, Issued", Valid until 26 November 2026,
Issued on 27 October 2026, with **Share by Email / WhatsApp**, **Record
acceptance** and **Make a new version**.
- **Say:** "The producer compares the Demo panel, adds the options, and
  issues one quotation with a number and a valid-until date. Sharing is
  simulated."

### 5d. Renewals at 45, 30 and 15 days (1 min), as Yousef Al Hammadi

**Switch view**, **Yousef Al Hammadi** (Principal broker), **Home**. Home
reads: Policies in force **87** (58 clients), Annual premium in force **AED
2,180,582.06**, Renewals due in 15, 30, 45 days **8, 17, 26**, Overdue
premiums **AED 45,659.25** (6 clients, 6 invoices), Past the insurer
follow-up target 7, Mismatches waiting 4, Cross-sell chances 16. (After the
motor sale in act 3 the tile reads 88 policies, 59 clients, AED
2,182,119.58 and cross-sell 17; see the avoid list.) Click **In 15 days** or
type `#/broker/renewals`: "Renewals desk": 45 days to go **9** (AED
467,669.19); 30 days to go **9** (AED 404,481.96); 15 days to go **8** (AED
269,959.36); 46 to 90 days **11**; Lapsed **8**; Company property renewals
**2**. Each row has reminders by WhatsApp or email, for example a client
with "45 days before ... Sent (simulated)", "30 days before ... Scheduled",
and the buttons **Start renewal quotation**, **Mark renewed**, **Mark
lost**.
- **Say:** "Home counts 8, 17 and 26 cumulatively; the desk splits them
  into the 45, 30 and 15-day bands. Reminders go out on a schedule; here
  they are simulated."

### 5e. Claims desk (0.5 min), still Yousef

Type `#/broker/claimdesk/board`: "Claims desk": Open claims **28**, To send
**7**, To call **7**, Follow-ups to send **7**; tabs All open 28, To call 7,
To send 7, With the insurer or garage 17, Waiting for us 4, Finished 15;
Motor 25, Medical 18. Each row shows the insurer desk, what we wait for and
the follow-up target ("Call the insurer").
- **Say:** "One board for motor and medical claims with the insurer: what to
  send, what to chase, who to call."
- **Optional:** a claim started in the client app (Faisal: **Claims**, **Motor
  accident**, **Start the claim**, any text, **Read the sample report**,
  **Add photo** six times, choose **Repair my car**, **Submit the claim**,
  number **MC-0001**) shows here as "MC-0001, Faisal Barakat, Motor claim,
  Ofuq Demo Insurance, Broker: send to the insurer, Submitted" and moves
  Open claims to 29. **Do not press Send to insurer** on it (see avoid).

## Act 6. Back office (5.5 min)

The online sales from act 3 change a few of these numbers. Where it
matters, both are given: "fresh tab" or "after act 3".

### 6a. George Haddad, finance officer: premiums, commission, VAT (3 min)

**Sign in:** **Switch view**, **I work at the brokerage**, **George
Haddad** (Premiums, insurer payments, commission and VAT).

1. **Home.** "6 premiums are overdue, 6 insurer statements wait to
   reconcile." Premiums due **AED 115,810.93** (19 invoices), Overdue **AED
   45,659.25** (6 clients, 6 invoices), Payment links sent 1, Insurer
   statements to reconcile **6** (4 mismatches).
2. **Premium book:** **Insurance**, **Premiums**: All **132** (**135** after
   act 3), Overdue 6, Owed in total 13, Paid 106 (109). Past-due page
   (`#/bkprem/past-due`): six invoices, led by Faisal Barakat AED 26,061.00
   (141 days late), then Anand Sabbagh AED 6,914.25, Layla Iyer AED
   5,176.50, Anand Aziz AED 3,836.70, Dalia Darwish AED 2,032.80, Mazen
   Farouk AED 1,638.00. **Line cash flow** shows rows Motor, Medical and
   Home.
3. **Commission from insurers:** `#/broker/commissions/statements`: "4 lines
   to look at across 6 statements" (October 2026). Expected / On the
   statement / Difference: Hayat Demo Health Cover 1,099.02 / 1,802.82 /
   -703.80 (1 to resolve); Mizan Demo Motor Cover 240.06 / 240.06 / 0.00;
   Najma Demo Insurance 1,273.70 / 811.55 / +462.15 (2 to resolve); Ofuq
   Demo Insurance 1,028.39 / 1,028.39 / 0.00; Sadaf Demo Assurance
   7,293.08 / 7,062.23 / +230.85 (1 to resolve); Wahat Demo Takaful
   1,370.13 / 1,370.13 / 0.00. Commission on the statements **AED
   12,315.18** (open `#/broker/commissions/overview`; expected AED
   12,304.38).
4. **VAT:** `#/broker/commissions/vat`, October 2026: Commission earned,
   net of VAT **AED 12,304.38**; Broker fees charged to clients AED 100.00;
   Brokerage income, net AED 12,404.38; VAT at 5% **AED 620.22**; Income
   with VAT AED 13,024.60. "The same journals are posted in the ledger."
5. **Producer commission:** `#/broker/commissions/splits`: commission paid
   on the broker's policies **AED 11,611.38**; producers and account
   handlers AED 7,547.44; agency share AED 4,063.94; "AED 703.80 was paid on
   a policy that is not in our book, and nobody is paid from it."
6. **Insurer accounts:** `#/broker/insurers/overview`: "The premium is
   remitted in full. The insurer pays our commission on its statement."
   Still to remit **AED 121,160.67** fresh (**AED 126,994.57** after act 3):
   Najma 24,165.28; Wahat 4,428.44; Sadaf 67,891.12 (70,999.02); Ofuq
   10,553.73 (13,279.73); Hayat 14,122.10; Mizan 0.00. Press **Ofuq Demo
   Insurance**, then **Prepare a remittance**, then **Prepare remittance
   (back office prepares, the principal broker releases)**. Collected AED
   10,553.73 (13,279.73), 8 lines (9), "Commission the insurer pays on its
   statement: reference only" AED 1,095.67 (1,253.10). The remittance
   waits for release.
- **Say:** "Commission comes on each insurer's statement; differences wait
  for the principal broker's sign-off. The premium goes to the insurer in
  full; commission is earned once, on the statement. The back office
  prepares, only the principal broker releases."

### 6b. Yousef Al Hammadi: release (0.5 min)

**Switch view**, **Yousef Al Hammadi**. Type
`#/broker/insurers/remittance/rm-001`, press **Release (principal broker
only)**: "Released on 27 October 2026. The journal is in the ledger.", with
a **Take back the release** option. (The Journal tab posts Dr 2010 Premium
payable to the insurer, Cr 1010 Bank, for the collected amount.)

### 6c. Maryam Al Qassimi, HR, and Yousef: the pay run with commission (2 min)

**Sign in:** **Switch view**, **I work at the brokerage**, **Maryam Al
Qassimi** (People, pay and producer commission in the pay run). Type
`#/pay-run/review`.

1. **Review October pay.** Net pay **AED 936,803.51**, Gross pay AED
   941,803.51, Deductions AED 5,000.00, People paid 31, "2 stop pay"
   (Khalfan Al Ghfeli: payment account not valid; Pooja Sharma: no payment
   account). Section "Commission from October statements: 5 people, **AED
   7,547.44**": Rakib Uddin (Producer 1) 2,363.64; Daniel Whitfield
   (Producer 2) 1,830.50; Nadia Siddiqui (Producer 3) 1,611.59; Jerome
   Castillo (Account handler 1) 814.00; Aisha Al Muhairi (Account handler
   2) 927.71, each with "Why this figure" and "Their split lines".
2. Press **Add to this pay run**. Net pay becomes **AED 944,350.95** (+AED
   7,547.44), Gross AED 949,350.95.
3. **Payslip (optional, 20 seconds):** type `#/people/emp-018/payslip`
   (Rakib Uddin). The card "Commission on this payslip": Commission AED
   2,363.64, Net pay with commission AED 15,013.64. Scroll to find it.
4. **Fix:** press **Continue to Fix**. "Salary file now AED 918,950.95, 30
   people, AED 25,400.00 held out." For each of the two "Stops pay" items
   press **Enter IBAN**, **Fill from bank letter**, **Save and check**.
   The file becomes AED 944,350.95, 31 people, nobody held out. Press
   **Mark reviewed** on the two checks that offer it.
5. **Sign off, as Yousef:** **Switch view**, Yousef Al Hammadi, type
   `#/pay-run/approve`, tick "I reviewed the changes and the held
   payments", press **Sign off pay run**, then **Sign off anyway** (two
   visa and Emirates ID notes remain open and do not hold pay). "The person
   who prepared it cannot sign it off."
6. **The salary file, as Maryam:** **Switch view**, Maryam Al Qassimi, type
   `#/pay-run/pay`: "File October pay", salary file **AED 944,350.95**, 31
   people, 63 lines. Press **Download salary file**, **Issue the salary
   file**, **Issue now**, choose **Demo channel**, press **Send through the
   Demo channel** ("Funds confirmation: Confirmed by the demo rule. This is
   not a check of a real account."), **Read the Demo channel's status**
   ("Matched (demo)"), then **Mark as paid, uploaded to the payroll bank**:
   "31 paid, 0 returned" and every line "Paid (demo)".
- **Say:** "The commission from the insurers' statements goes into the pay
  run and the payslip with no re-typing. Preparing, signing off and issuing
  are done by three different people. Nothing here touches a real bank."
- **Notice:** names in the pay run now match the sales slots (Rakib Uddin,
  Aisha Al Muhairi); the file total moves by exactly the commission.
- **Pinned figures:** before the IBANs are fixed the salary file is AED
  918,950.95 (30 people); after, AED 944,350.95.

## Act 7. The bank still exists (optional, 30 seconds)

Open the address with `?tenant=zarqan` (a new tab keeps the broker data
apart). "Sign in to Zarqan Demo Bank" with its own people (Fatima Al Ketbi,
HR manager; Khalid Al Nuaimi, General manager; Vikram Rao, IT manager; and
more). **Say:** "The same product runs a bank unchanged. Today is about the
broker." Do not sign in.

---

## Avoid clicking (seen on the live site)

Each point says where it is.

**Wrong or unfinished**
1. **Claims desk, a claim started in the app: Send to insurer.** Where:
   `#/broker/claimdesk/claim/mc-1`, **Send to insurer**. The message lists
   every paper as Missing (police report, licence, registration card,
   "Photos, 0 of 6") although the client added the report and six photos.
   Show the row and timeline only.
2. **Yousef's Home counts only the online motor sale.** After act 3 it shows
   88 policies and 59 clients (up AED 1,537.52); the online health and
   home sales do not raise it (87 stays), while the premium book, cash flow
   and Insurer accounts DO include the health and home sales
   (Ofuq 13,279.73, Sadaf 70,999.02) and NOT the motor sale. Do not say
   "every online sale reaches every page".
3. **A salesperson (Aisha) sees the whole firm on the New quotation
   "Client" list** (all clients, including Faisal Barakat; seen again on
   8 December). The earlier walk also found Insurance > Premiums and the
   assistant's "Which clients are overdue?" showing the whole firm; I did
   not re-open those two, so keep away from them as Aisha. Her Home,
   Leads, Clients and refusal page are correct.
4. **The company's vehicle request is not visible to the broker** on the
   pages I opened (Client 360, Endorsements, Inbox). The joiner (Group
   medical, Endorsements: "New joiner: Layla Demo Hassan, Requested by the
   company (Noura Al Ketbi), Waiting for the account handler, AED 652.39")
   and the message (the client page) are. Show the joiner and message, not
   the vehicle, on the broker side.
5. **The assistant's "Show all" button** answers with the Children list
   again. Use **Show all on the network page** instead.
6. **New motor policy terms say "Ask your account handler"** (excess and
   repairs) where the quote knew them (open item, HANDOVER 4.4 #5).
7. **Online health policy numbering and downloads.** Numbers depend on the
   order of sales (PN-MED-2026-0002 here), the receipt is RC-ON-0001, and
   the done page has no certificate or receipt download (HANDOVER 4.4 #6).
8. **Company contacts see everything.** Noura and Rashid both see the
   whole company; the door says "Demo: roles are not narrowed yet."
9. **References such as `preq-001`, `pq-0001`, `bq-0001`** are plain ids.
   Do not read them aloud as policy numbers.
10. **Pay run is a long path.** The sign-off button stays off until both
    IBANs are entered and the sign-off must be Yousef's. Do not promise "one
    click to paid".

**Do not say**
- Do not say the AI is live: the document reader and the assistant are
  rule-based and labelled Demo.
- Do not say any insurer, WhatsApp, card or bank is connected.
- Do not say Arabic or a mobile app is ready (Arabic is parked).
- Do not promise dates, prices or compliance; the prices come from Demo
  rating rules.

**Open items from HANDOVER 4.4 not re-checked** (polish, not failures):
cancelled policy shown first for Mazen; "Dental AED 0.00" where a plan says
Not covered; certificate in another member's name; Emirates ID read as a
trade licence; e-card watermark; census CSV dates; the commission "Hide
amounts" lines. Do not open Mazen Farouk's app, e-cards, or the census upload.

## Reset

- Fastest and safest: close the private window and open a new one. A
  reload does **not** reset.
- Staff seats also have **Reset the demo story** in the "Signed in as ..."
  menu (not tested in this walk; check the figures after it).
- After a reset, the Yousef Home figures are 87 policies, 58 clients, AED
  2,180,582.06.

## Short version (5 minutes)

1. **Start screen** (0.25). Three doors, "one set of data".
2. **Client** (1). Faisal Barakat, **My cover**, **Ask**: "Which hospitals in
   Sharjah does my policy cover?", **Children**, Yasmin Demo Hospital.
   **Sign out**.
3. **Online home sale** (1.5). **I am a client**, **Get a home quote**, the
   steps with the sample title deed note, choose Sadaf AED 3,263.30,
   **Pay**, policy PN-HOM-2026-0001 (first sale), **Set up your app**.
4. **Company** (0.75). Noura Al Ketbi, Group medical (73 members), **Request a
   joiner** for Layla Demo Hassan.
5. **Brokerage** (1). Vikram Menon: **New leads to assign** (Hind Demo
   Saeed or the home buyer) to Aisha Al Muhairi, **Assign**; Aisha: Leads,
   then `#/broker/clients/cli-053`, "Not in your book".
6. **Money** (0.5). Maryam Al Qassimi, `#/pay-run/review`, **Add to this
   pay run**: AED 936,803.51 becomes AED 944,350.95. Close.

## Likely questions, honest answers

- **"Is the AI real?"** No. The reader and the assistant follow fixed rules
  over the app's own data and are labelled Demo. The live product would
  use an AI service.
- **"Is the payment real?"** No. The card is a simulated checkout; "Demo:
  nothing is charged."
- **"Are these real insurers, hospitals and prices?"** No. Everything is
  fictional ("Demo"); prices come from demo rating rules.
- **"Do the insurers connect live?"** No. Sending, replies, WhatsApp, email
  and the salary file are simulated.
- **"Who sees which clients?"** The manager and principal broker see all; a
  salesperson sees their own leads and clients. A few pages are not narrowed
  yet (avoid list 3).
- **"Where is the data?"** In your browser tab for the demo. A live product
  would use a hosted database.
- **"What is not built yet?"** Arabic, a live AI service, narrowing of
  company contact roles, and the polish items in the avoid list.
