STATUS: DONE

# Demo script: one day at Sahra Demo Insurance Brokers

For the owner, to follow live. About 24 minutes. Written on 7 December
2026 from a click-through of the broker edition (branch
`claude/broker-int`) with Playwright, as each seat, at desktop width.
Every figure below was read off the screen during that run.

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
   "Demo: switch person". The ones you need:

| Seat | Person (menu) | Used for |
|---|---|---|
| Principal broker | Yousef Al Hammadi | Almost everything |
| Back office | George Haddad (Finance officer) | Commission |
| Client | Client (this is Faisal Barakat, `cli-053`) | The client's app |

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
    premium in force AED 2,166,355.00** (net of VAT, all insurers).
  - Renewals due: in 15 days **7**; in 30 days **15**; in 45 days **23**.
  - Needs your attention: **Overdue premiums AED 45,606.75** (6 clients,
    6 invoices); **Past the insurer follow-up target 10** (2 motor,
    8 medical); **Mismatches waiting for sign-off 4** (3 statements to
    resolve, 3 ready to sign off); **Cross-sell chances 15**.
- **Do not scroll below the tiles** (see the "do not click" list).
- **Say:** "Each figure opens the page it is worked out on."

## 2. Renewals due at 15, 30 and 45 days (1.5 min)

- **Seat:** Principal broker. **Click:** the "In 45 days" tile, or go
  to `#/broker/renewals`.
- **Say:** "Every policy ending in the next 90 days, with the reminder
  schedule per client and channel. Reminders are simulated."
- **Shows** (the page splits the days into bands, so the numbers differ
  from the Home tiles by design: 8 + 8 + 7 = 23):
  - 45 days to go **8**, AED 464,237.55; 30 days to go **8**,
    AED 399,855.75; 15 days to go **7**, AED 269,308.20; 46 to 90 days
    **11**, AED 239,540.70; **Lapsed 8**, AED 84,345.45.
  - First row: **Maya Zaman**, AED 11,409.30, OFQ-2025-00038H, ends
    4 Dec 2026. Reminders by email: 45 days before (20 Oct) "Sent
    (simulated)"; 30 days before (4 Nov) "Scheduled"; 15 days before
    (19 Nov) "Scheduled".
  - **Harbour Demo Logistics LLC**, AED 425,722.50, ends 11 Dec 2026,
    state "Paid: waiting for the producer to issue the renewed policy".
  - Motor rows show "Vehicle registration due" beside the policy end.
- **Say:** "Start renewal quotation" is on every row, and opens the
  builder with the policy already filled in.

## 3. Client 360 (2.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/clients/cli-053`
  (Faisal Barakat). Do not search by name: there are two clients called
  Faisal Barakat.
- **Say:** "One page for the whole client: household, cover, claims,
  money owed and every message."
- **Shows:**
  - Red banner: "Premium overdue. 1 invoice(s) are overdue." with
    **AED 26,061.00**.
  - Four figures: Live policies **2**; Live premium with VAT
    **AED 27,636.00**; Open claims **1**; Overdue **AED 26,061.00**
    (each has "Why this figure").
  - Household: Barakat household (Faisal head, Salma spouse, Dalia and
    Yasmin children; Dalia and Yasmin also beneficiaries).
  - Policies: **NJM-2026-00090H** medical family, Najma Demo Insurance,
    ends 2027-05-11; **OFQ-2026-00084M** motor comprehensive, Ofuq Demo
    Insurance, ends 2027-10-11. Vehicle: Mazda 6 2015, AD Z 9375.
  - Claim **CLM-2026-0035** (Dalia Barakat), status tpa-reviewing.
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
  sample insurer panel."
- **Clicks and figures:**
  1. Leave Client as "A new prospect" and type a name in the prospect
     box (the box beside the client list), for example "Khalid Demo
     Prospect". Defaults: Motor, comprehensive, saloon, value AED
     75,000, year 2024, private, driver aged 35, 2 years without a
     claim, Dubai.
  2. Five sample insurers answer, side by side (the motor panel is five
     insurers, not six). Totals with 5% VAT:
     - Ofuq Demo Insurance **AED 1,957.64** ("Lowest price"; premium
       AED 1,864.42; excess AED 1,000.00)
     - Wahat Demo Takaful **AED 2,082.02** (AED 1,982.88; excess
       AED 750.00)
     - Mizan Demo Motor Cover **AED 2,104.57** (AED 2,004.35; excess
       AED 500.00)
     - Najma Demo Insurance **AED 2,126.25** (AED 2,025.00; excess
       AED 500.00)
     - Sadaf Demo Assurance **AED 2,211.30** (AED 2,106.00; excess
       AED 500.00)
     Each shows add-ons as included, priced, or "Not offered".
  3. Press "Add to the quotation" on the top three (Ofuq, Wahat,
     Mizan). A fourth is refused: "The quotation shows up to three
     options."
  4. Tick "recommended" on **Wahat Demo Takaful**. It turns green.
  5. Broker fee before VAT: type **150**. Each option then reads:
     Ofuq subtotal AED 2,014.42, VAT AED 100.72, **total AED 2,115.14**;
     Wahat AED 2,132.88, AED 106.64, **AED 2,239.52**; Mizan
     AED 2,154.35, AED 107.72, **AED 2,262.07**.
  6. Press "Issue quotation". You land on `bq-0001`, version 1, "Valid
     until 2026-11-26" (the default 30 days), with "Download PDF".
  7. Leave "Share by" on WhatsApp and press "Share with the client".
     Message: "Demo: a message with bq-0001 would go to Khalid Demo
     Prospect (prospect) by WhatsApp. Nothing was sent." The status
     becomes "Shared with the client".
  8. "The client chose" Wahat Demo Takaful, "Told us by" WhatsApp,
     press "Record acceptance". Status: **Accepted**.
- **Say:** "Editing an issued quotation makes version 2 and keeps
  version 1." (Button: "Make a new version".) Optionally switch Line to
  Medical: five insurers again, Essential Care for one adult aged
  26 to 35 from **AED 2,270.10** (Ofuq) up to AED 2,535.75 (Wahat).
- **Careful:** this quotation is a new record. It does not feed the next
  step. See "do not click".

## 5. Bind and issue, invoice, payment link, instalments, certificate, app invite (3 min)

- **Seat:** Principal broker.
- **a. Bind and issue.** **Address:** `#/crm/issue`. **Say:** "The
  accepted quotation goes to the insurer. Demo: no insurer system is
  called." Header counts: Accepted, ready to place **5**; the others 0.
  On the card **Priya Mansoor: Motor, Q-011** (Premium and fee
  AED 1,843.00; VAT 5% on the total):
  1. In "Placed with" pick **Sadaf Demo Assurance** (the list starts on
     Najma), press "Place with insurer". Shows **AED 1,935.15**, "Sent
     to the insurer, waiting for their reply".
  2. "Record the insurer's cover note (demo)" gives "Cover confirmed by
     the insurer".
  3. "Issue policy number" gives **PN-MOT-2026-0001**, "Premium not
     yet paid".
  4. "Record premium paid (demo)" gives "Premium paid" and two buttons,
     **Certificate (sample)** and **Invoice (sample)**.
- **b. Premium invoice, payment link, instalments.** **Address:**
  `#/bkprem/invoice/inv-0088` (Anand Iyer, WHT-2026-00088H). **Say:**
  "Payment links are simulated. Clients pay by card, wallet or
  instalments." Total **AED 16,647.75**, Paid AED 0.00, due 9 Nov 2026.
  - "Make a payment link": `https://pay.demo.example/l/001-00088`,
    with Card, Wallet and Instalments buttons.
  - "Set up 4 instalments": **AED 4,161.93** on 9 Nov, 9 Dec, 8 Jan
    2027, and **AED 4,161.96** on 7 Feb 2027 (adds to 16,647.75).
  - Do not use INV-2026-00090 here: it changes the Home figures.
- **c. App invite.** **Address:** `#/broker-access/clients`. **Say:**
  "After a client has paid, they get the app." Press "Send app invite"
  on **Mazen Farouk**: "Invite sent on 27 October 2026. Waiting for the
  client to open it." You can open the demo link: "Set up your app
  account", step 1 of 2, choose a password (not saved anywhere). Faisal
  Barakat (the first one in the list) already shows "Signed in to the
  app".

## 6. A motor claim, start to insurer (3.5 min)

- **Seat:** Principal broker.
- **a. Smart intake.** **Address:** `#/broker/motorclaims/intake`. Pick
  policy **OFQ-2026-00035M: Dalia Malik**, then "Start the claim".
  **Say:** "On a phone, the client does this from a WhatsApp link.
  Demo: the claim link and the report reader are simulated."
  - Policy rules banner: **Agency repair**; **Excess AED 1,000.00**,
    "Excess to be confirmed... applies only if you are at fault";
    "A replacement car is covered. Roadside help is not covered."
  - "Read the sample report": accident date **2026-10-27**, report
    number **DEMO-AR-2026-9001**, plate **AD S 9749**, fault slip
    colour **red**. Press the four "Confirm" buttons. The three colour
    meanings on screen are labelled "Placeholder... to be confirmed by
    the owner": do not read them out (see "do not click").
  - Guided photos: "Add photo" six times (front, rear, left, right,
    damaged area, odometer), each time-stamped. Banner: "All six
    photos are in."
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
  all in the list at `#/broker/motorclaims/claims` (25 motor claims).
- **c. Dispatch to the insurer, inbox, timers.** The claim you just made
  is a separate record. For the insurer side use the claims desk:
  - `#/broker-claimdesk/claim/clm-011` (CLM-2026-0011, Sara Barakat,
    AED 16,800.00, Ofuq): tab **Send to the insurer**. Shows the
    notification to "Rania Demo, claims@ofuq.demo.example", subject
    "Claim notification CLM-2026-0011: OFQ-2026-00095M", attachments
    police report, licence, registration card, and "Photos, 3 of 6
    guided shots: Missing". Press "Send without 1 missing". The claim
    turns **On time**, target **29 October 2026, 10:00**.
  - `#/broker-claimdesk/inbox`: **To file (3)**, **Matched to a claim
    (39)**; for example "Claim registered MZN-CLM-00925", matched to
    CLM-2026-0025.
  - `#/broker-claimdesk/board`, button **To call (7)**: red dots on
    **CLM-2026-0009** (Reem Khoury, Wahat, repair order target 23 Oct
    18:00) and **CLM-2026-0010** (Palm Demo Dental Group, register
    target 26 Oct 12:00), plus medical claims. Open CLM-2026-0010, tab
    **Follow-up**: "Send follow-up" then "Log a call" gives "27 October
    2026, 10:00: Called Wahat Demo Takaful about CLM-2026-0010."
  - `#/broker-claimdesk/settings`: targets are the broker's own
    settings: 24 hours to register, 48 to issue a repair order, 72 to
    decide a medical claim (Sadaf 96, Hayat 48).
- **Say:** "Targets are our own settings, not promises to anyone."

## 7. Medical pre-authorisation (0.5 min)

- **Seat:** Principal broker. **Address:** `#/broker-medical-claims`
  (18 claims), open **CLM-2026-0043**.
- **Shows:** Pre-authorisation, Salma Darwish, Sand Demo Catering LLC,
  Hamra Demo Clinic, Nabd Demo Health Administration, **Claimed
  AED 43,300.00**, "Being reviewed". Line to read to the client: "The
  administrator is reviewing your claim." It states the status only,
  not a payment date. Follow-up log: chase on 31 October 2026.
- **Say:** "Also in the list: CLM-2026-0039, Sara Aziz, AED 47,600.00,
  'Pre-authorisation given'." This page tracks; it does not create a
  request.

## 8. Group medical with pro-rata endorsement (1.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/group-medical`
  (6 companies), then **Harbour Demo Logistics LLC** (`.../cli-001`).
- **Shows:** Najma Demo Insurance, Enhanced Care, **73 members**
  (40 employees + 33 dependants), **annual premium AED 403,410.00**,
  cover ends **11 December 2026**; 75 people in the census, 2 left.
  Visa end dates are shown per member.
- **Clicks:** tab "Add or remove a member"
  (`#/broker/group-medical/cli-001/add`). Name "Layla Demo Joiner", date
  of birth 1995-03-15, Emirates ID 784-1995-1234567-1, visa ends
  2028-01-31, press "Work out and record the endorsement". Then tab
  "Endorsements" and "Why this figure":
  - Annual premium for the age band **AED 4,930.00**
  - Days left in the policy year **46** of 365
  - Pro-rata premium **AED 621.32**; VAT 5% **AED 31.07**; endorsement
    total **AED 652.39**. "Each step rounds to the fils, half up."
- **Say:** "Leavers work the other way: a credit." Existing example:
  Leaver Reem Sabbagh, **-AED 723.29**, sent to the insurer (demo).

## 9. Fleet with multi-car discount (0.5 min)

- **Seat:** Principal broker. **Address:** `#/broker/fleets` (18), then
  `#/broker-fleets/company%3Acli-001` (Harbour Demo Logistics LLC).
- **Shows:** 20 vehicles, motor premium **AED 37,911.00**, **10%
  multi-car discount at renewal, AED 3,791.10**. Family example:
  Barakat household, 3 vehicles, AED 11,344.00, 8%, AED 907.52.
- **Say:** "Start fleet renewal" renews the lot in one step. It records
  the start of a renewal ("Renewal started on 2026-10-27, Take back").
  It does not make a quotation.

## 10. Commission reconciliation and producer splits (2 min)

- **Seat:** switch to **Back office: George Haddad**. His Home reads
  "6 premiums are overdue, 6 insurer statements wait to reconcile":
  premiums due **AED 115,758.43** (19 invoices), overdue
  **AED 45,606.75**, 4 mismatches to resolve.
- **Address:** `#/broker/commissions/overview` ("Commission from
  insurers", October 2026). **Shows:** commission received
  **AED 12,332.68**; all insurers expected AED 12,321.88, difference
  **-AED 10.80**; signed off 0 of 6; 4 lines to resolve. Hayat expected
  AED 1,099.02, received AED 1,802.82 (**-AED 703.80**); Najma
  AED 1,273.70 against AED 811.55 (**+AED 462.15**); Sadaf AED 7,293.08
  against AED 7,062.23 (**+AED 230.85**). Mizan, Ofuq, Wahat match.
- **Statement:** `#/broker/commissions/statements`, open **Najma Demo
  Insurance** (2 to resolve):
  - NJM-2026-00029M clawback differs: expected **-AED 153.69**,
    statement **-AED 197.52**, difference **+AED 43.83**. Press
    "Dispute with the insurer".
  - NJM-2026-00050M not on the statement: expected **AED 418.32**,
    statement AED 0.00. Press "Ask the insurer to pay".
  - The status turns "Ready to sign off". Press "Sign off": "Signed off
    on 27 October 2026." Drafts to the insurer are labelled "Demo, not
    sent".
- **Splits:** `#/broker/commissions/splits`. Paid out **AED 11,628.88**:
  Producer PR-01 **AED 2,372.39** (15 lines), PR-02 AED 1,830.50,
  PR-03 AED 1,611.59, Account handler AH-01 AED 816.63, AH-02
  AED 927.71, Agency AED 4,070.06.
- **VAT:** `#/broker/commissions/vat`. Commission net AED 12,321.88
  plus fees AED 100.00 gives income AED 12,421.88; **VAT at 5%
  AED 621.09**; with VAT AED 13,042.97, then the month's journal lines.
- **Say:** "Statements here are sample data. Nothing is sent to an
  insurer and nothing is paid from here."

## 11. Dashboards (1 min)

- **Seat:** switch back to Principal broker. **Address:**
  `#/broker/insights`.
- **Shows:** In-force premium **AED 2,166,355.00** (82 policies);
  retention **73.3%** (22 renewed, 8 lapsed); by line: group medical
  6 policies AED 1,610,418.00 (74.3%), individual and family medical
  25, AED 370,313.00 (17.1%), motor 51, AED 185,624.00 (8.6%).
  By insurer, Najma first: AED 858,431.00 (39.6%).
- **Tabs to open:** Insurers (commission earned, claims against
  premium); Lead scores (Joanna Mansoor, medical, AED 52,147.00,
  **71/100 High**); Renewal risk (HYT-2026-00004H, Sand Demo Catering,
  AED 114,546.00, **40/80 High**); Cross-sell (Saif Khoury, medical no
  motor, AED 32,079.00).
- **Say:** "The scores are plain sample rules, not a statistical model."
  Skip the "against a year ago" tile (see "do not click").

## 12. Audit and consent (1 min)

- **Seat:** Principal broker. **Address:** `#/broker/compliance/activity`.
- **Shows:** Activity, 200 lines, newest first, each with date, client
  and who; for example 2026-10-26 "Emirates ID on file", Amira Hashmi,
  AH-02. Tab **Consent** (120 clients): each client's latest answer for
  marketing, call recording, data sharing; a change of mind is a new
  line and the old one stays. Tab **Documents** (409): **12 expired**,
  **50 expire soon** (within 60 days). Tab **Sign-in**: second step
  On for principal broker, sales team manager and account handler.
- **Say:** "The product keeps the trail and the consent record. It
  tracks dates; it does not decide anything for you." The Sign-in tab
  shows the rule only; the sign-in screen itself does not ask for the
  second step in this demo.
- **Optional:** `#/broker/docs/scan`: choose "Vehicle registration
  card", client **Daniel Malik**, vehicle, "Scan sample". Plate AD J
  5359, Hyundai Sonata 2019, expiry 2026-10-07, each field marked Sure
  or Check; "File on the client's record" after ticking each field.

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
    OFQ-2026-00084M, yearly cost with VAT **AED 1,575.00**; agreed
    vehicle value AED 31,500.00; excess AED 1,000.00; Agency repair;
    add-ons priced; digital insurance card for the 2015 Mazda 6,
    AD Z 9375; "Terms and conditions" labelled "SAMPLE - fictional".
  - **My network** (same page): Medical network, 11 places, for example
    "Nakhla Demo Hospital, Direct billing, Hospital, Dubai", and
    garages near me: "Oryx Demo Agency Service, Abu Dhabi, about 14 km".
  - **Claims** (`#/client/claims`): Medical reimbursement, Being
    reviewed, CLM-2026-0035, Najma, filed 18 August 2026, **Claimed
    AED 3,260.00**.
  - **Payments** (`#/client/payments`): the past-due premium and
    "Pay by link": "Demo: payment links. Pay by card, wallet or
    instalments." (Press only to show the link
    `https://pay.demo.example/p/01400090` and the three buttons; see
    "do not click".)
  - **Documents** (`#/client/documents`): two certificates and two
    policy schedules, "Download PDF", all samples.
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

- Pay or set up instalments on INV-2026-00090 (Faisal Barakat): Home
  overdue goes from **AED 45,606.75, 6 clients** to **AED 19,545.75,
  5 clients**.
- Sign off Najma: "Statements signed off" goes from 0 of 6.
- Each new quotation takes the next number (`bq-0001`, `bq-0002`).
- Each motor intake takes the next number (`MC-0001`, `MC-0002`).

## Do not click (found broken or awkward)

For the controller to fix before the demo; until then, avoid.

1. **Home: "To do" and "Notices" under the tiles, every seat**
   (`#/home`). They still show the bank fixture: "October salary date
   and cut-off", "Annual review 2026 is open", "Sign off the hiring
   request for Client checks analyst", "Review ... self-assessment",
   "Sign off a requisition: REQ-0002", "purchase order: PO-0003".
   Stop at the tiles.
2. **Navigation: People, Operations, Pay, Reports** (`#/people`,
   `#/time-off`, `#/pay-run/review`). Payroll and HR for the staff, not
   a broker's work ("Review October pay", "Payment account not valid").
   Use only "Insurance" and "Home".
3. **Sign-in page and seat menu, other seats.** The sign-in page shows
   HR manager, IT manager, "People who are leaving" (Daniel Whitfield,
   "settlement document"), PRO coordinator, Office administrator,
   Branch manager, Auditor and more. Use only Principal broker, Sales
   team manager, Account handler, Finance officer, Accountant, Client.
4. **Client app: "Motor accident" button** (`#/client/claims`). It says
   "The motor claim form (client intake) opens here once it is
   connected. Until then, message your account handler." Show the
   motor intake from the staff side (step 6). The "Medical bill" form
   does open.
5. **Client app: paying** (`#/client/payments`, "Pay by link", then
   Card). It says "Thank you", but after a reload the invoice is due
   again, the client Home still shows "Payment due", and the back office
   never sees it. Show the link only; do the payment on the staff
   invoice.
6. **A quotation built for a new prospect** (`#/broker/quotes/new`) has
   "Opportunity: None linked": acceptance does not move anything to
   binding and the quote never appears on `#/crm/issue`. For an
   existing client, qt-002 (Daniel Malik) says "Opportunity opp-025 is
   now at binding" but `#/crm/issue` still lists the same 5, without
   him. Use Q-011 on the Bind and issue page as scripted.
7. **qt-002 as the comparison example** (`#/broker/quotes`). Its three
   options carry the same price (AED 1,575.00 each). Use the builder,
   not this one.
8. **Builder with a client picked** (`#/broker/quotes/new?client=cli-053`).
   The 2015 vehicle is 11 years old, so only three insurers answer, and
   they all give AED 1,575.00, yet Najma is labelled "Lowest price". Use
   "A new prospect".
9. **A claim started by the intake** (MC-0001) is on the motor claims
   list (26) but not on the claims desk, which stays at 43 claims and
   28 open. Do not go from your new claim to the desk; use CLM-2026-0011
   as scripted.
10. **Fault colour meanings** on the intake read "Placeholder: ... (to be
    confirmed by the owner)". Do not read them out.
11. **Premium invoice INV-2026-00090** (`#/bkprem/invoice/inv-0090`):
    make the payment link and read it, but do not set up instalments or
    record payment (the Home figures move). The invoice route is
    `inv-0090`; the printed id "INV-2026-00084" in a route fails with
    "This invoice is not in the premium book".
12. **Different overdue figures.** Home: AED 45,606.75 (6 clients, 6
    invoices). Insights: "Past due AED 58,287.99, 9 invoices". Do not put
    the two side by side. Likewise Home "Past the insurer follow-up
    target 10" against the desk's "To call 7".
13. **Group medical list** (`#/broker/group-medical`): "Changes this
    month" reads 0 for every company, yet Harbour has recent
    endorsements. Open a company page rather than reading that column.
14. **Insights tile "Against a year ago +768.7%"** (`#/broker/insights`).
    The page itself says the history is short. Skip it. When I clicked the
    word "Retention" it hit the tile, not the tab, and the table did
    not change; open the tabs from the tab row.
15. **Duplicate names.** The client list has two Faisal Barakat, two
    Yasmin Nasser and several Khalid Mansoor. Open clients by address.
16. **Client app access** (`#/broker-access/clients`): "Send app
    invite" is offered to **Omar Aziz**, "Not paid yet", although the
    page says clients can use the app once they have paid.
17. **Lowercase words** in places: "whatsapp" (preferred channel on the
    client page), "Tpa reviewing" and "Sent to tpa" on the claims desk
    board, claim status "tpa-reviewing" on the client page. Do not read
    these aloud.
18. **Odd dates on the claims desk "To call" list:** medical claims with
    targets in March and April 2026 (months late). Mention only the two
    motor claims.
19. **Message times after the clock:** on Olive Demo Trading Co
    (`cli-007`) WhatsApp messages are stamped 17:48 and 12:53 today,
    though the clock reads 10:00. Do not point at them.
20. **CRM pages** (`#/crm/pipeline`, Overview, Contacts, Companies,
    Reports tabs): the heading reads "Every Opportunities by stage" and
    the owners are names not on any seat. Use `#/crm/issue` only.
