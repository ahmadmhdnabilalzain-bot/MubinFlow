STATUS: DONE (candidate 82954173c)

# Demo script: one system for a UAE insurance broker, through three doors

For the presenter. Sahra Demo Insurance Brokers, MubinFlow broker edition.
Walked step by step, by hand in a real browser (Playwright, Chromium at
1440 x 900), on branch `claude/broker-int` at commit `82954173c`, built
with `vite build` and served with `vite preview`. Every figure below was
read off the screen during that walk. Where a figure depends on what you
clicked earlier, the step says so.

**This file replaces the old `DEMO-SCRIPT.md`.** The old one was a
back-office-only walk (principal broker, 24 minutes). It is kept as
`DEMO-SCRIPT-ONE-DAY.md` for deep dives; its figures belong to the state
before the online journeys, so do not mix the two.

Screenshots, one per act (and a few extra), are in `docs/broker/look/d3/`
(54 files at 1440 x 900, named `actN...`).

## The story in one breath

One system for a broker, shown through three doors. **Individuals and
companies** buy online from a link with no account; documents are read
with notes; five Demo insurers quote side by side; the customer chooses,
pays by card (Demo), and the policy and the app appear. **Corporates**
(a fleet and group medical) ask for changes and quotes. **The brokerage**
gives the new lead out, each salesperson sees their own book, and the
same data runs renewals, claims, commission, premium remittance, VAT, and
pay with commission. An assistant answers on all three sides.

Say once, at the start: **"This is a demo with fictional data. Every
person, company and insurer is invented and marked Demo. The insurer,
WhatsApp, card and reader connections are simulated."**

Words to use: "pre-authorisation", "accepted", "issued", "released".
The product avoids one sign-off word; use the four above instead.

## Before you start (not in the 30 minutes)

1. **Open one fresh private window** and keep it for the whole run.
   The demo keeps your clicks in that tab. A new window starts clean;
   a reload keeps your clicks (tested).
2. **Open the plain address** (no `#` page, no `?tenant=`). You should see
   "Sahra Demo Insurance Brokers" and three doors. If you see a sign-in
   page or a bank, add `?tenant=sahra`.
3. **Fetch the sample files once.** Sign in at the brokerage door as the
   Account handler (Jerome Castillo), open `#/broker-docread/samples`
   ("Sample documents"), press **PDF** on "Emirates ID, EXPIRED" and keep
   the downloaded file on your desktop. Then press **Switch view** (below)
   and reset (see "Reset"). The sample page has a "Download all (zip)".
4. **Seats and doors.** Start screen, three doors:
   - **I am a customer**: Faisal Barakat, Nadia Aziz, Mazen Farouk, and
     "New visitor": Get a motor quote, Get a health quote.
   - **I am a company**: Noura Al Ketbi (HR), Rashid Karim (fleet),
     Mariam Al Falasi (another company).
   - **I work at the brokerage**: Yousef Al Hammadi (principal broker),
     Vikram Menon (sales team manager), Jerome Castillo (account
     handler), Aisha Al Muhairi (salesperson), George Haddad (finance
     officer), Khalfan Al Ghfeli (accountant), Maryam Al Qassimi (HR).
5. **Changing person.** Customer and company screens: top bar,
   **Switch view**. Staff screens: top right "Signed in as ...", then
   **Switch view** in the menu. Both return to the start screen. **After
   you sign in again the app opens on the page the last person was on:
   press Home (or type the address).** Close the Ask panel first: on a
   laptop it covers the account menu.
6. **Addresses.** Type the part after `#` in the address bar, for example
   `#/home`. A change after `#` does not reload, so your clicks stay.
7. **The demo "today"** is Tuesday 27 October 2026 (Home says so).

## Timing (main path, about 29 minutes)

| Act | What | Minutes |
|---|---|---|
| 1 | Start screen | 1 |
| 2 | Customer: online motor buy, the app, the assistant, a document, a claim | 9 |
| 3 | Company: HR contact, joiner, vehicle, quote request, assistant | 5 |
| 4 | Brokerage: manager gives the lead out | 2 |
| 5 | Brokerage: a salesperson sees only their own book | 2 |
| 6 | Brokerage: quotation across insurers, renewal | 2.5 |
| 7 | Claims desk, principal broker's Home | 2 |
| 8 | Back office: statements, VAT, remittance | 3 |
| 9 | HR: commission into the pay run and the payslip; producer performance | 2.5 |

If you run short, cut act 3's vehicle and quote request, act 6's renewal,
and the commission statements in act 8. A 10-minute path is at the end.

---

## Act 1. The start screen (1 min)

- **Open:** the plain address.
- **See:** "Sahra Demo Insurance Brokers", "Choose who you are to see the
  app as they see it.", three doors: **I am a customer** (Individuals and
  families: cars and health cover), **I am a company** (A company insuring
  its staff and its cars), **I work at the brokerage** (The broker's team:
  sales, claims and money). Line at the foot: "Demo: all three see the
  same live data."
- **Say:** "One system, three doors. A customer, a company and the
  brokerage all work on the same data. Whatever the customer does, the
  brokerage sees."
- Screenshot: `act1-start-screen.png`.

## Act 2. The customer (9 min)

### 2a. Online motor buy from a link, no account (4 min)

- **Open:** I am a customer, then under "New visitor, no policy yet" press
  **Get a motor quote** (address `#/get-quote/motor`).
  In real marketing this is the link in a WhatsApp or email campaign.
  (A personal link looks like `#/get-quote/qte_...`; see "Do not click".)
- **Step 1, About you:** Full name `Omar Demo Customer`; Mobile `0501234567`;
  Email `omar.demo@example.test`; Emirate you live in `Sharjah`;
  **Continue**. Header reads "Quick motor quote, Step 1 of 5".
- **Step 2, Your car:** press **Upload registration card (front and
  back)**, then **Upload test certificate** (both are SAMPLE files, the
  demo reader fills the form). Fields fill: Toyota, Corolla, SE, 2021,
  Saloon, 4 cylinders, plate DX A 7012 (Dubai), chassis
  SMP9C2L3R4N5T6V70, first registration 14 March 2021, test date 2 March
  2026, car value AED 59,000. Type Date of birth `14/05/1990`, Licence
  issue date `01/06/2010`, Years without a claim `3`. **Continue**.
  - There are also "Or upload your own registration card" panels:
    drag a file there to show the reader; a real photo is not read and the
    screen says so.
- **Step 3, Quotes:** "5 insurers. Cheapest first. Prices include 5% VAT."
  Comprehensive tab:
  | Insurer | Price with VAT | Excess | Included |
  |---|---|---|---|
  | Ofuq Demo Insurance (Lowest price) | AED 1,614.40 | AED 1,000.00 | Agency repair |
  | Wahat Demo Takaful | AED 1,715.94 | AED 750.00 | Roadside help |
  | Mizan Demo Motor Cover | AED 1,735.62 | AED 500.00 | Replacement car |
  | Najma Demo Insurance | AED 1,754.55 | AED 500.00 | Personal accident |
  | Sadaf Demo Assurance | AED 1,821.63 | AED 500.00 | None |

  Open **Why this price** on Ofuq: base 3.16% of AED 59,000.00 is AED
  1,864.40, then the driver, no-claim, vehicle age, use and emirate
  factors, ending "VAT at 5% on AED 1,537.52 is AED 76.88". Press
  **Choose this quote - Ofuq Demo Insurance**.
- **Step 4, Review and pay:** Premium AED 1,537.52, VAT at 5% AED 76.88,
  Total to pay AED 1,614.40; documents received, both marked SAMPLE.
  Tick **I have read the terms**, press **Pay by card (Demo)** (the card
  is already filled: DEMO CARDHOLDER, 0000 0000 0000 0000, 12/30, 000),
  then **Pay AED 1,614.40**.
- **Step 5, Done:** "Your policy is issued". Policy number
  **PN-MOT-2026-F0001**, receipt RCT-F0001, certificate CERT-F0001, total
  AED 1,614.40, downloadable SAMPLE certificate and receipt.
- **Say:** "Five Demo insurers, side by side, from a form with no account.
  The sale is simulated: nothing was charged. The broker already knows
  price and margin."
- Screenshots: `act2-customer-door`, `act2-motor-step1`,
  `act2-motor-step2-car`, `act2-motor-step3-quotes`,
  `act2-motor-step4-pay`, `act2a-policy-issued`.

### 2b. The customer's app (2 min)

- **Press Set up your app.** Password: any 8 characters, twice
  (`DemoPass123`), **Next**; code `482913` (the page prints it);
  **Finish set-up**; **Sign in to the app**.
- **Home:** "Welcome, Omar Demo Customer". Policies in force **1**,
  Payments due **0**, Open claims **0**. Policy "Motor, comprehensive,
  Ofuq Demo Insurance, PN-MOT-2026-F0001. Until 26 October 2027".
- **My cover:** Yearly cost with VAT AED 1,614.40; agreed vehicle value AED
  59,000.00; excess AED 1,000.00; Repairs: Agency repair; add-ons listed
  with prices; digital card "2021 Toyota Corolla SE, DX A 7012"; "My
  network, Garages near me": Emirate filter Dubai, Abu Dhabi, Sharjah;
  "Najd Demo Agency Service, Sharjah, about 12 km. Sat to Thu, 8am to
  6pm. Agency repair".
- **Say:** "Two minutes after paying, the customer has the policy, the cover
  and the garage network."
- Screenshots: `act2b-app-home-omar`, `act2c-my-cover-omar`.

### 2c. The assistant, "which hospitals in Sharjah" (2 min)

Omar has only a car, so use a family with health cover.

- **Switch view**, I am a customer, **Faisal Barakat**. Press **Home**.
  Home: Policies in force **2**, Payments due **1**, Open claims **1**;
  "Payment due, Past due, AED 26,061.00, INV-2026-00090, due 8 June 2026".
- Press the green **Ask** button (bottom right; **not** the "Ask the
  assistant" tile, see "Do not click"). The panel says "Demo assistant:
  answers come from this demo's data; the live product uses an AI model."
- Type `Which hospitals in Sharjah are covered by my policy?` **Send**.
  It asks one question: "Which kind of care are you looking for?" with
  buttons Paediatrics, Orthopaedics, Maternity, Dental, General practice,
  Cardiology; and says "From your policy NJM-2026-00090H, Standard
  network".
- Press **Paediatrics**. Answer: "1 paediatrics hospital in Sharjah in your
  Standard network: Yasmin Demo Hospital, Sharjah. Hospital, General
  practice, Maternity, Paediatrics. Direct billing. Subject to the policy
  terms and the insurer." Buttons: **Show all on the network page**, **Try
  Dubai**.
- **Say:** "It answers from this person's own policy and network, asks one
  short question, then proposes. Close it before you switch person."
- Screenshots: `act2e-assistant-hospitals`, `act2d-faisal-home`.

### 2d. A document read with a note (1 min)

- Close the panel. Press **Documents**. Top block "Add a paper to your
  file": Which paper = **Emirates ID**; press **Choose a file** and pick
  the `eid-expired.pdf` you kept (or drag it in).
- **See:** the fields read, then the amber note "This Emirates ID expired
  on 3 March 2026. Ask for a current one." tagged "Worth checking", and
  "Notes never stop you. You can continue."
- Press **Save to the file**: "Saved on the file. Worth checking: a task
  was raised for the handler."
- **Say:** "The reader checks and adds notes. It never blocks a customer."
- Screenshot: `act3f-document-read-note`.

### 2e. A claim (1.5 min)

- Press **Claims**, **Motor accident**. Policy "2015 Mazda 6,
  OFQ-2026-00084M" (plate AD Z 9375); "What your policy says": agency
  repair, excess AED 1,000.00 "applies only if you are at fault"; a
  replacement car and roadside help are not covered.
- Press **Start the claim**. Fill **What happened** (`Another car hit my
  rear bumper at a traffic light.`), **Date of the accident**
  (26 October 2026), **Where it happened** (`Sheikh Zayed Road, Dubai`),
  **Save what happened**. Press **Read the sample police report**: it
  reads accident date 27 October 2026, report number DEMO-AR-2026-9001,
  plate AD Z 9375, fault slip colour red. Press **Add photo** six times
  ("All six photos are in"). Choose **Repair my car**. Press **Submit the
  claim**.
- **See:** "Claim submitted. Your handler checks it today." "Your claim
  number is **MC-0001**." "My claims 2": the new Motor claim "Submitted"
  and the existing CLM-2026-0035 "Being reviewed", claimed AED 3,260.00
  (Dalia Barakat).
- **Say:** "The customer starts the claim in the app; the brokerage's
  claims desk gets it in act 7."
- Screenshots: `act2f-claim-ready`, `act2f-claim-submitted`.

## Act 3. The company (5 min)

- **Switch view**, I am a company, **Noura Al Ketbi** (HR and
  Administration Manager, Harbour Demo Logistics LLC). Press **Overview**.
- **See:** "Welcome, Noura Al Ketbi". Policies in force **2**, Invoices
  due **1**, Open requests **0**, Staff medical claims **0**. Policies:
  "Medical, group, Enhanced Care, Renewal due, Najma Demo Insurance,
  NJM-2025-00001H, 12 December 2025 to 11 December 2026, AED 425,722.50";
  "Motor, comprehensive, Fleet comprehensive, NJM-2025-00008M, 27 December
  2025 to 26 December 2026, 20 vehicles, AED 39,806.55". Invoice
  INV-2026-00098, due 12 November 2026, AED 498.82.
- **Say:** "A company contact sees the whole company: group medical and
  fleet, never commission and never an employee's medical detail."
- Screenshot: `act3a-company-overview`.
- **Group medical:** 73 members in cover (Employees 40, Dependants 33);
  names, category and joining date only; plan Enhanced Care, annual limit
  AED 250,000.00, Standard network, outpatient co-pay 10%, deductible AED
  250.00, maternity AED 15,000.00, dental AED 1,500.00, optical AED 500.00.
  Screenshot `act3b-group-medical`.
- **A joiner:** press **Request a joiner**: Full name `Layla Demo Hassan`,
  Date of birth `09/03/1994`, Emirates ID `784-1994-1234567-1`, Visa ends
  `30/06/2028`, **Send the request**. See "Request sent: Layla Demo
  Hassan. Your account handler checks it today." and "1 joiner waiting".
  Overview then shows "Your open requests: New joiner: Layla Demo Hassan,
  Requested". Screenshot `act3b-joiner-form`.
- **A vehicle:** press **Fleet** (20 vehicles, cover ends 26 December
  2026, AED 39,806.55), **Request to add a vehicle**: Make `Toyota`, Model
  `Hiace`, Year `2026`, Value `95000`, Plate `DX K 4401`, **Send the
  request**: "Add vehicle: DX K 4401, From 27 October 2026, Requested".
  Screenshot `act3c-fleet-request`.
- **Documents read:** the quote request below uses the sample trade
  licence and census.
- **A group medical quote request (public page):** press **Switch view**
  (do not use the "Quote group medical" tile, see "Do not click"). With the
  start screen showing, type `#/get-quote/group-medical` in the address
  bar. Company name `Marina Demo Trading LLC`; press **Use a sample trade
  licence** ("trade-licence-sample.pdf, SAMPLE - fictional"); Contact name
  `Hind Demo Saeed`, email `hind@marina-demo.example.test`, phone
  `0509876543`; Current insurer `Najma Demo Insurance`; Renewal date
  `15/01/2027`; press **Use the sample file**: "census-sample.csv, Members
  8, Employees 5, Dependants 3, By age band 31-40: 2, 0-17: 1, 18-30: 2,
  41-50: 3, by gender female: 4, male: 4, by category A: 4, B: 3, C: 1".
  **Send the request**: "Your request is with us ... Reference: Request
  002". Screenshot `act3d-company-quote-request`.
- **The assistant for a company:** sign in again as Noura (start screen,
  I am a company), press **Ask**: `How many employees are covered?` ->
  "40 employees and 33 dependants are covered (73 members in all)" ("From
  your company's group medical policy NJM-2025-00001H"); `What does
  category B cover?` -> "Category B: Enhanced Care, standard network ...";
  `Who claimed and what is the diagnosis?` -> "Medical claim details stay
  private: I can give counts only." Screenshot `act3e-company-assistant`.
- **Say:** "The company asks; the broker's team will see the joiner as a
  waiting change. Employees' medical details are never shown to the
  company."

## Act 4. The brokerage: the manager gives the new lead out (2 min)

- **Switch view**, I work at the brokerage, **Vikram Menon** (Sales team
  manager). Press **Home**.
- **See:** "2 quotations wait for clients, 9 renewals are at risk." A tile
  **New leads to assign 1** ("Online quotes and campaigns, nobody owns them
  yet"). Team pipeline by stage: Lead intake 9, AED 121,222.00; Risk
  assessment 8, AED 295,314.00; Insurer submission 6, AED 48,880.00; Quote
  comparison 8, AED 96,887.00; Binding 5, AED 76,101.00; Issued 6, AED
  106,005.00. The list "New leads to assign (1)": **Omar Demo Customer,
  Online quote**, a salesperson picker (Jerome Castillo, Aisha Al Muhairi,
  Rakib Uddin, Daniel Whitfield, Nadia Siddiqui) and **Assign**, and a
  button **Share out evenly**.
- **Click:** pick **Aisha Al Muhairi, Account handler**, press **Assign**.
  The tile and list go to 0 ("No new leads are waiting.").
- **Optional (30 seconds): campaigns.** Open `#/broker-campaigns`: four
  campaigns. "New car, new cover" (New motor, WhatsApp, 5 October 2026):
  Sent 25, Opened 13, Started the form 7, Saw quotes 7, Bought 2, Premium
  won AED 1,721.00, Expected commission AED 197.11; "Open link for social
  posts: `#/get-quote/motor`"; each person has their own link. Screenshot
  `act4c-campaign-results`.
- **Say:** "The online buyer arrives with no owner. The manager gives them
  to a salesperson, or shares leads out in turn."
- Screenshots: `act4-brokerage-door`, `act4a-manager-home`,
  `act4b-assign-lead`.

## Act 5. A salesperson sees only their own book (2 min)

- **Switch view** (menu), brokerage door, **Aisha Al Muhairi**
  (Salesperson). Press **Home**.
- **See:** "1 quotation waits for your clients, 7 renewals are due in 30
  days." My work: My quotations waiting **1** (10 accepted, cover to
  place); My renewals due in 30 days **7** (12 within 45 days); Client
  documents expiring **14** (10 expired); My clients' open claims **9**; My
  clients' overdue premiums **AED 6,814.50** (2 clients); Messages waiting
  for a reply **19**.
- **Leads** (`#/crm/leads`): All 3: Joanna Mansoor, Rima Khoury and
  **Omar Demo Customer, Online quote, Aisha Al Muhairi, 27 October 2026**.
  (Her own online lead is there; the other two belong to clients she
  handles.)
- **Clients** (`#/broker/clients`): "**62 in the list**" (the principal
  and manager see all of them; Jerome Castillo sees 59 and does not see
  Omar Demo Customer).
- **A client that is not hers:** type `#/broker/clients/cli-053` (Faisal
  Barakat): "Not in your book: This client is in Rakib Uddin and Jerome
  Castillo's book. Ask the sales team manager to reassign it."
- **Say:** "A salesperson sees their own leads and clients, and what hangs
  off them. The manager reassigns. The principal broker sees everything."
- **Do not** open Insurance > Premiums, the assistant "Which clients are
  overdue?", Group medical or the quote client list as Aisha: they show the
  whole firm (see "Do not click").
- Screenshots: `act5a-aisha-home`, `act5b-aisha-leads`,
  `act5c-aisha-clients`, `act5d-aisha-refusal`, `act5f-joiner-request-on-staff`
  (the company's joiner on the staff Endorsements tab: "New joiner: Layla
  Demo Hassan, Requested by the company (Noura Al Ketbi), Waiting for the
  account handler, AED 652.39").

## Act 6. Quotation across insurers, and a renewal (2.5 min)

Still as Aisha.

- **Quotation:** type `#/broker/quotes/new`. Choose "A new prospect",
  Prospect's name `Hind Demo Saeed`; leave the defaults (Motor,
  Comprehensive, Saloon, vehicle value AED 75,000, year 2024, private,
  driver 35, 2 years without a claim, Dubai). Section 2, Compare insurers:
  | Insurer | Total with 5% VAT | Premium | Excess |
  |---|---|---|---|
  | Ofuq Demo Insurance (Lowest price) | AED 1,957.64 | AED 1,864.42 | AED 1,000.00 |
  | Wahat Demo Takaful | AED 2,082.02 | AED 1,982.88 | AED 750.00 |
  | Mizan Demo Motor Cover | AED 2,104.57 | AED 2,004.35 | AED 500.00 |
  | Najma Demo Insurance | AED 2,126.25 | AED 2,025.00 | AED 500.00 |
  | Sadaf Demo Assurance | AED 2,211.30 | AED 2,106.00 | AED 500.00 |

  Press **Add to the quotation** on Ofuq and on Wahat, then **Issue
  quotation**: "Quotation bq-0001, version 1, Issued", Valid until 26
  November 2026, Issued on 27 October 2026, totals AED 1,957.64 and AED
  2,082.02; "Share by Email / WhatsApp", "Record acceptance".
  Screenshots `act6a-quote-compare`, `act6b-quote-issued`.
- **Renewal:** type `#/broker/renewals`. Bands: 45 days to go **5**, AED
  24,764.25; 30 days to go **5**, AED 380,135.70; 15 days to go **2**, AED
  6,581.40; 46 to 90 days **7**, AED 57,869.70; Lapsed **2**, AED
  48,674.85. First row "Daniel Fernandes, AED 3,982.65, SDF-2025-00066H,
  Ends 8 December 2026", reminders by WhatsApp: "45 days before ... Sent
  (simulated)", "30 days ... Scheduled", "15 days ... Scheduled". On the
  second row **Olive Demo Trading Co** (OFQ-2025-00010M, AED 2,404.50, ends
  11 December 2026) press **Start renewal quotation**: "Renewal of policy
  OFQ-2025-00010M, ending 11 December 2026 ... Carried over: Comprehensive,
  Sharjah." The vehicle is 11 years old: Sadaf Demo Assurance and Ofuq Demo
  Insurance say "Cannot quote this risk: Vehicle is 11 years old; this
  insurer rates up to 10" (and "up to 8"); Wahat Demo Takaful AED 1,523.66
  (Lowest price), Najma Demo Insurance AED 1,600.59, Mizan Demo Motor Cover
  AED 1,638.00.
- **Say:** "Each insurer has its own rules, so some decline an old van; the
  rest quote. The renewal starts with the policy already filled in."
- Screenshots: `act6c-renewals`, `act6d-renewal-quote`.

## Act 7. The claims desk and the principal broker's Home (2 min)

- **Switch view**, brokerage door, **Yousef Al Hammadi** (Principal
  broker). Type `#/broker-claimdesk/board`.
- **See:** "Claims desk, 44 in the list". Open claims **29**, To send **8**,
  To call **7**, Follow-ups to send **7**. The new row: "MC-0001, Faisal
  Barakat, Motor claim, Ofuq Demo Insurance, Broker: send to the insurer,
  Submitted, AED 0.00". Open it: "Submitted from the client app", a
  follow-up on 27 October 2026, 09:00. **Do not press Send to insurer**
  (see "Do not click").
- **Home** (`#/home`), after the online sale and with fresh figures:
  Policies in force **83** (58 clients; **82** and 57 before the online
  sale); Annual premium in force **AED 2,167,906.52** (AED 2,166,369.00
  before: up by AED 1,537.52, the premium without VAT); Renewals due in 15,
  30, 45 days **7, 15, 23**; Overdue premiums **AED 45,659.25** (6 clients,
  6 invoices); Past the insurer follow-up target **7** (2 motor, 5
  medical); Mismatches waiting for sign-off **4**; Client documents
  expiring **75** (32 expired); Cross-sell chances **16** (15 in the earlier
  walk of the old script: Omar has a car and no medical cover).
- **Say:** "The online sale is already in the book, and the cross-sell flag
  went up by one."
- Screenshots: `act7b-claims-desk`, `act7c-new-claim-on-desk`,
  `act7a-principal-home`. Optional: press **Ask** as the broker:
  `Which clients are overdue?` -> "6 invoices are overdue, from 6 clients"
  (Faisal Barakat AED 26,061.00 141 days late, Anand Sabbagh AED 6,914.25,
  Layla Iyer AED 5,176.50, Anand Aziz AED 3,836.70, Dalia Darwish AED
  2,032.80, Mazen Farouk AED 1,638.00); screenshot `act7d-staff-assistant`.

## Act 8. Back office: commission, VAT, remittance (3 min)

- **Switch view**, **George Haddad** (Finance officer). Home: "6 premiums are
  overdue, 6 insurer statements wait to reconcile." Premiums due **AED
  115,810.93** (19 invoices); Overdue **AED 45,659.25**; Insurer statements
  to reconcile **6** (4 mismatches). Screenshot `act8a-george-home`.
- **Commission from insurers:** `#/broker-commissions/statements`. "4 lines
  to look at across 6 statements." Expected / Received / Difference:
  Hayat Demo Health Cover 1,099.02 / 1,802.82 / -703.80 (1 to resolve);
  Mizan Demo Motor Cover 240.06 / 240.06 / 0.00 (Ready to sign off); Najma
  Demo Insurance 1,273.70 / 811.55 / +462.15 (2 to resolve); Ofuq Demo
  Insurance 1,028.39 / 1,028.39 / 0.00 (Ready); Sadaf Demo Assurance
  7,293.08 / 7,062.23 / +230.85 (1 to resolve); Wahat Demo Takaful
  1,370.13 / 1,370.13 / 0.00 (Ready). Received in total AED 12,315.18.
  Open Ofuq: "Ready to sign off", "Only the principal broker signs off a
  statement." Screenshots `act8b-commission-statements`, `act8c-ofuq-statement`.
- **VAT:** `#/broker-commissions/vat`. October 2026: Commission earned, net
  of VAT **AED 12,304.38**; Broker fees charged to clients **AED 100.00**;
  Brokerage income, net **AED 12,404.38**; VAT at 5% **AED 620.22**; Income
  with VAT **AED 13,024.60**; the same journals are in the ledger.
  Screenshot `act8d-vat`.
- **Premium remittance:** `#/broker-insurers/overview`. "The premium is
  remitted in full. The insurer pays our commission on its statement."
  Still to remit, all insurers **AED 118,146.19**; Najma 21,150.80; Wahat
  4,428.44; Sadaf 67,891.12; Ofuq 10,553.73; Hayat 14,122.10; Mizan 0.00.
  Press **Ofuq Demo Insurance**, **Prepare a remittance**, then **Prepare
  remittance (back office prepares, the principal broker releases)**.
  Remittances tab, **REM-001**: October 2026, AED 10,553.73, "Waiting for
  release", 8 lines, and the **Release (principal broker only)** button is
  disabled for George. Screenshots `act8e-insurer-accounts`,
  `act8f-prepare-remittance`, `act8g-remittance-prepared`.
- **Release:** switch to **Yousef Al Hammadi**, type
  `#/broker-insurers/remittance/rm-001`, press **Release (principal broker
  only)**: "Released on 27 October 2026. The journal is in the ledger."
  Journal tab: "Dr 2010, Premium payable to the insurer AED 10,553.73; Cr
  1010, Bank AED 10,553.73". Screenshot `act8h-remittance-released`.
- **Say:** "The premium goes to the insurer in full; commission is earned
  once, on the insurer's statement. The back office prepares, only the
  principal broker releases."

## Act 9. HR: commission into pay; producer performance (2.5 min)

- **Switch view**, **Maryam Al Qassimi** (HR). Type `#/pay-run/review`.
- **See:** "Review October pay". Net pay **AED 936,803.51**; Gross pay AED
  941,803.51; Deductions AED 5,000.00; People paid 31; "2 stop pay" (two
  people held out of the salary file). Section "Commission from October
  statements: 5 people, **AED 7,547.44**": Saeed Al Ketbi (Producer 1,
  Rakib Uddin) 2,363.64; Mouza Al Dhaheri (Producer 2, Daniel Whitfield)
  1,830.50; Nadia Siddiqui (Producer 3) 1,611.59; Fatima Al Zaabi (Account
  handler 1, Jerome Castillo) 814.00; Sheikha Al Nuaimi (Account handler 2,
  Aisha Al Muhairi) 927.71. Each has "Why this figure" and "Their split
  lines". Screenshot `act9a-pay-run`.
- **Click:** **Add to this pay run**. Net pay becomes **AED 944,350.95**
  (Gross AED 949,350.95), exactly 7,547.44 more; Saeed's row: "Commission
  from October statements: AED 2,363.64 ... AED 14,113.64". Screenshot
  `act9b-commission-in-pay-run`.
- **Payslip:** type `#/people/emp-008/payslip` (Saeed Al Ketbi). The
  Earnings part reads Basic AED 7,750.00, Housing AED 3,100.00, Transport
  AED 900.00, Net AED 11,750.00. **Scroll to the card "Commission on this
  payslip": Commission AED 2,363.64, Net pay with commission AED
  14,113.64.** Screenshot `act9c-payslip-commission`.
- **Producer performance** (principal broker): switch to **Yousef Al
  Hammadi**, type `#/broker-performance`. October 2026: Premium written this
  month **AED 305,214.00**; by slot: PR-01 60,835.00 (86% of AED 70,000);
  PR-02 50,458.00 (105% of AED 48,000); PR-03 41,314.00 (82% of AED
  50,000); AH-01 78,178.00 (104% of AED 75,000); AH-02 74,429.00 (106% of
  AED 70,000); Commission earned and paid 7,547.44 in all. Screenshot
  `act9d-producer-performance`.
- **Say:** "Commission goes from the insurers' statements into the pay run
  and the payslip, with no re-typing, and into the principal broker's
  performance page. Every step can be undone."
- Do not say "Rakib Uddin is paid as Saeed Al Ketbi" (see "Do not click").

---

## Do not click, and what to avoid saying

Each of these was met during this walk. "Where" is the exact place.

**Broken or unfinished**

1. **Customer Home, tile "Ask the assistant" shows "Coming next"** (the
   assistant is live: use the green **Ask** button bottom right). Where:
   customer Home, Quick actions.
2. **"Get a new quote" (customer Home) and "Quote a new fleet" / "Quote
   group medical" (company Overview) all open "This page is not part of
   your account".** Open the quote pages from the start screen (New
   visitor links) or, signed out, by address (`#/get-quote/motor`,
   `#/get-quote/group-medical`).
3. **Claims desk, a claim from the app: "Send to insurer" shows every
   paper as Missing** (police report, driving licence, registration card,
   "Photos, 0 of 6") and the summary reads only "Motor accident", although
   the customer added the sample report and six photos in the app. Where:
   `#/broker-claimdesk/claim/mc-1`, button **Send to insurer**. Show the
   row and the timeline only.
4. **The online sale is not in the money views.** PN-MOT-2026-F0001 is on
   the Home (83 policies, +AED 1,537.52) but is **not** in Insurer accounts
   (Ofuq's receipts list 20 lines and no RCT-F0001; REM-001 carries 8 lines
   and AED 10,553.73), not in the commission statements, and not in
   Producer performance (AED 305,214.00 is unchanged). Do not claim the
   sale flows into remittance, commission or pay.
5. **A salesperson (Aisha) sees the whole firm on four pages**: Insurance
   > Premiums (All 128, Overdue 6), the assistant's "Which clients are
   overdue?" (all six clients, including Faisal Barakat who is not hers;
   her Home says 2 clients, AED 6,814.50), `#/broker/group-medical` (all
   six companies) and the New quotation "Client" list (every client's
   name). Clients, Leads, Renewals, Claims and the client pages are
   scoped correctly. Do not open these four as a salesperson.
6. **Pay names do not match sales names.** The pay run and the payslip name
   the roster person (Saeed Al Ketbi, Mouza Al Dhaheri, Fatima Al Zaabi,
   Sheikha Al Nuaimi) beside the sales slot ("Producer 1, Rakib Uddin").
   Daniel Whitfield (Producer 2) is listed in HR as having left on 15
   October. Do not read both names aloud. Say "pay is matched to the sales
   slot".
7. **The payslip's top "Net pay AED 11,750.00" does not include the
   commission.** Scroll to the "Commission on this payslip" card (net pay
   with commission AED 14,113.64).
8. **Group medical tile on a salesperson's Home** read 1 early in the run
   (Aisha) and 0 later with no action between; do not point at it.
9. **A personal campaign link fills the name only.** `#/get-quote/qte_...`
   for "Priya Darwish" fills her name; mobile and email stay blank.

**Confusing, but harmless**

10. **After you switch person the app keeps the last page** (for example
    My cover, or a quotation). Press Home first.
11. **The Ask panel covers the account menu** on a laptop. Close it before
    switching person.
12. **A prospect quotation (bq-0001) shows "Opportunity: None linked"** and
    does not change "My quotations waiting".
13. **Fleet:** a few vehicles read "registration ends 7 October 2026" or
    earlier than today; they are old sample data.
14. **Health journey:** I walked it only to the plan comparison (family of
    three, Dubai: 15 plans, Essential from AED 7,402.50 a year with VAT,
    Ofuq Demo Insurance) and did not pay. Do not demo the health purchase
    unrehearsed; use Faisal's hospital question instead.
15. **Not walked:** the Arabic screens (parked), Client 360 in this
    build, campaigns "Follow up" and "New campaign", medical
    pre-authorisation, mobile width. Do not open them live.

## Reset: start clean between runs

- **In the app:** staff screens only. Top right "Signed in as ..." >
  **Reset the demo story**. Tested: Home goes back to Policies in force
  **82** (57 clients) and AED 2,166,369.00; the online sale and other quotations
  vanish; you stay signed in as the same person.
- **Customer and company screens have no reset.** Press **Switch view**,
  go to the brokerage door, sign in as any staff seat, reset, then press
  **Switch view** again.
- **Or open a new private window.** The demo keeps its data in the browser
  tab; a new window or a fresh browser starts from the original figures.
  A reload does **not** reset (tested).
- Check after a reset: Home as the principal broker reads 82 policies,
  57 clients, AED 2,166,369.00.

## Short path (10 minutes)

1. **Start screen** (0.5): the three doors; the line "all three see the
   same live data".
2. **Online buy** (3.5): customer door, **Get a motor quote**; step 1 with
   Omar Demo Customer, step 2 with the two sample uploads (Toyota Corolla
   2021, AED 59,000), step 3 five quotes, Ofuq lowest AED 1,614.40, step 4
   pay by card (Demo), step 5 policy PN-MOT-2026-F0001. **Set up your
   app** and **My cover** (excess AED 1,000.00, Najd Demo Agency Service).
3. **Assistant** (1): Faisal Barakat, **Ask**, "Which hospitals in Sharjah
   are covered by my policy?" > Paediatrics > Yasmin Demo Hospital.
4. **Company** (1.5): Noura Al Ketbi, Group medical (73 members), **Request
   a joiner** for Layla Demo Hassan.
5. **Brokerage** (2.5): Vikram Menon, **New leads to assign** (Omar Demo
   Customer) > Aisha Al Muhairi > **Assign**; as Aisha: Clients **62**, the
   lead, then `#/broker/clients/cli-053`: "Not in your book".
6. **Money and pay** (1): Maryam Al Qassimi, `#/pay-run/review`, **Add to
   this pay run**: AED 936,803.51 becomes AED 944,350.95. Close on
   Yousef's Home: 83 policies, AED 2,167,906.52.

## Likely audience questions, honest answers

- **"Is the AI real?"** The document reader and the assistant in the demo
  work from fixed rules over the app's own data. They are labelled Demo on
  screen. The live product would use an AI service; that is a later
  decision. No AI key is used in the demo.
- **"Is the payment real?"** No. The card is a simulated checkout marked
  Demo; "Demo: nothing is charged." A payment link is also simulated.
- **"Are these real insurers, hospitals and prices?"** No. Every insurer,
  hospital, garage and person is fictional ("Demo"). Prices come from
  demo rating rules whose levels were checked against public market ranges
  but are not market quotes.
- **"Do the insurers connect live?"** No. Sending to an insurer, the
  payment file, WhatsApp and email are simulated; the screen says "Demo:
  nothing was sent".
- **"Does the reader read a real Emirates ID?"** It reads the SAMPLE files
  built into the demo (PDF, picture, CSV, spreadsheet). A real photo is not
  read: the screen says "I could not read this part: please type it". Notes
  such as "This Emirates ID expired on 3 March 2026" never block anyone.
- **"What can a company contact see?"** Both its policies, members' names,
  categories and joining dates, vehicles, invoices. Medical claims show as a
  count only; the assistant refuses diagnosis questions. Commission is never
  shown.
- **"Who sees which clients?"** The manager and the principal broker see
  all; a salesperson sees their own leads, clients, renewals and claims
  (see "Do not click" item 5 for four pages that are not yet scoped).
- **"Is the commission right?"** Commission follows each insurer's
  statement; differences wait for the principal broker's sign-off; VAT is
  5% of brokerage income. Producer shares come from fixed demo splits.
- **"Does it work in Arabic or on a phone?"** Arabic is parked in this
  edition (English fallback). The online journeys are laid out for phone
  width, and a mobile app is planned for later; I did not test phone width
  in this walk.
- **"Where is the data?"** In your browser for the demo; there is no server
  and nothing leaves the tab. A live product would use a hosted database.
- **"What is not built yet?"** The online sale flowing into remittance,
  commission statements and producer performance; the claim's documents
  reaching the claims desk; the four unscoped pages above. Say so plainly.
