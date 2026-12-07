STATUS: DONE

# AW9: end-to-end walk of the broker edition (no product code changed)

Build: `claude/broker-int`, served with `E2E_COMPANY=broker E2E_PORT=4571`
(`?tenant=sahra`; bank `?tenant=zarqan`). Playwright chromium at 390x844
(phone) and 1440x900; `pageerror` and console errors listened to on every
page: **zero errors across every walk**. Demo date in the app: 27 Oct 2026.
Pictures (small PNGs): `docs/broker/look/aw9/`.

## Findings

Seats: V = public visitor, B = Brokerage staff (employee/gm/hr), N = Noura
(HR contact), R = Rashid (fleet contact).

| # | Step | Seat | Page | What I did | Expected | Saw | Sev | Suggested fix |
|---|------|------|------|-----------|----------|-----|-----|---------------|
| 1 | A3 | V | `#/get-quote/motor` Quotes | Ticked "Replacement car" on the cheapest card (Ofuq) | The card stays where it is while I choose extras | Cards re-sort on every tick: Ofuq moved 1st to 5th, Wahat jumped to the top; the card under my thumb vanishes. Totals themselves are right | medium | Keep card order fixed from the base price while the page is open; show a "Cheapest with your extras" tag instead of moving cards (`a-p-quotes.png`) |
| 2 | A (second journey) | B | `#/broker/online-quotes`, `#/crm/activities` | Left a journey at the Quotes step with no payment; opened staff pages | Listed under "Quotes not finished" and a "Follow up the unfinished online quote" task on the handler (page says "A follow-up task is with the handler") | Listed, and the lead exists ("Online quote", New), but **no follow-up task** exists (36 tasks, none for the visitor). The task only appears after "Send me a payment link" | medium | Create the task when the quote is saved at the Quotes step, or reword the page line to say when the task appears (`a-p-unfinished-list.png`) |
| 3 | A (second journey) | B | `#/broker/online-quotes` | Read the unfinished row | Plain date, filled columns | Raw date "2026-10-27" (ISO) and four "-" columns | medium | Format with the demo-date formatter ("27 October 2026"); show the car, price and step reached |
| 4 | B1 | N | `#/client/members` | Sent a joiner request | A visible "Request sent" line and consistent counts | No confirmation on the page (form just closes; the request only shows on Overview). Counts disagree: "Members in cover 73, Employees 41, Dependants 33" (41+33=74), because the employee count moved on request | medium | Show "Request sent: Sana Demo Joiner, your handler checks it today" in place; count pending joiners separately from members in cover (`b-joiner-sent.png`) |
| 5 | B (staff) | B | `#/broker-group-medical/cli-001` | Opened Harbour after the requests | One clear member count and premium for the company | Three premiums on the path: 396,780 (if changes apply), 403,410 (applied only), 425,722.50 (invoice/cover page, with VAT); members 72 / 73 / 76 in the list heading | low | Label each figure's basis in one line ("net of VAT", "with VAT") and keep the list heading to the same count as the cards (`b-staff-gm-detail.png`) |
| 6 | A5 | B | `#/bkprem/premiums` | Read the premium book | Blank cells empty or "No discount" | The word "None" appears 108 times (a column of "None" before every status) | low | Render empty as "-" or hide the column when empty (`b-staff-premiums.png`) |
| 7 | A5 | B | `#/broker/clients/fnc-0001` (Client 360) | Opened the buyer | One invoice and its receipt | One invoice INV-MOT-2026-F0001 (no duplicate, good) but no receipt line; the receipt (RC-RCT-F0001) shows only in the client app Payments | low | Add the receipt number beside "Paid" in Client 360 |
| 8 | A5 | B | `#/crm/contacts` | Looked for the buyer's source | Source "Online quote" on the contact | Lead shows "Online quote"; the contact row only says "Client" | low | Carry the lead source onto the contact line |
| 9 | B3 | N | `#/client/members` | Pressed "E-card" | Card opens in view | Works, but the card opens far below the member list (page scrolls 530 px) and its text has no "SAMPLE - fictional" line in the page text | low | Open the card in a sheet at the top; add the SAMPLE line (`b-ecard-after-click.png`) |
| 10 | B4 | N | `#/client/claims` | Opened "Start a motor claim" at 390 | Controls at least 44 px | Two inputs are 32 px high (136x32 and 201x32) | low | Raise those inputs to 44 px |
| 11 | E | B | `#/crm/issue` at 390 | Measured taps | At least 44 px | Five "Place with insurer" insurer lists are 21 px high; search boxes on Clients, Premiums, Group medical, Fleets are 42 px | medium (issue page), low (search) | Give the insurer pick a 44 px row; set search height to 44 (`e-p-issue-small-targets.png`) |
| 12 | C | V | `#/get-quote/fleet`, `#/get-quote/group-medical` | Sent both requests | No internal ids on a public page | "Reference: bkco-qr-001" (raw id). Also an empty send names only the first missing field ("the company name") | low | Show a plain reference ("Request 001") and list every missing field at once (`c-p-fleet-done.png`) |
| 13 | B | N, R | `#/client/fleet`, `#/client/members` | Compared the two contacts | HR sees staff cover, fleet manager sees vehicles | Both contacts see both pages and can raise both kinds of request | low | Decide whether roles narrow the buttons; fine for the demo if said aloud |
| 14 | D | B (bank) | `#/broker/clients` etc. | Opened broker pages as a bank seat | Nothing broker-related named | Page says "Broker pages is not on for your company, Open HR switches modules" (names a broker area; grammar "Broker pages is") | low | Show the plain "This page is not available" for module-off broker sections on the bank |

No high-severity findings.

## What worked (all verified in the browser)

**A. Individual online motor purchase (390 and 1440)**
- Open link with nobody signed in: five steps, progress shown, answers kept on reload.
- Wrong chassis ("ABC123") named in plain words (17 letters and digits, no I, O or Q); driver born 2015 named ("must be 18 to 85"); a driver aged 23 is quoted higher (140% age factor, "Driver is under 25, so the excess includes AED 1,000.00 extra") and "Why this price" shows each factor.
- SAMPLE registration card and test certificate fill make, model, plate, chassis, dates; labelled "SAMPLE - fictional".
- Five Demo insurers, cheapest first; badges only where figures differ; totals add up with 5% VAT (premium 1,649.12 + VAT 82.46 = 1,731.58, checked on screen and on the review page); add-on toggles change the total and untick returns it.
- Pay by card (Demo): needs the terms tick (named), then "Your policy is issued": policy PN-MOT-2026-F0001, receipt, SAMPLE certificate and receipt, "Demo: nothing was charged".
- "Set up your app" (password, code, sign in): client app shows the policy, cover, excess, add-ons, the garage network (Garages near me), documents (certificate, schedule, registration card), Payments with INV-MOT-2026-F0001 and receipt, Claims start.
- Staff: lead "Online quote" (converted), opportunity "Motor (online quote)" at 100%, `#/crm/issue` placement with certificate and invoice samples, task "Check the documents for PN-MOT-2026-F0001" due today, client Mariam Al Demo created (producer and handler Jerome Castillo), ONE invoice in the premium book (127 to 128 rows) and one in Client 360, Home: policies in force 82 to 83, annual premium 2,166,369.00 to 2,168,018.12 (= +1,649.12 net, exact), Cross-sell chance shown.

**B. Company side (Noura and Rashid, Harbour Demo Logistics LLC)**
- Overview, group medical (73 members: names, category, joining date only), member e-cards, network and benefits, fleet (20 vehicles with certificates), claims (motor only; medical shown as a count), invoices (pay by link: card, wallet or instalments, Demo), documents (trade licence SAMPLE, census, schedules, certificates): no sideways scroll, no small targets except finding 10, no errors.
- Joiner, leaver and add-vehicle requests all sent; Overview lists them with "Your account handler checks it today".
- Staff: the joiner and leaver show on Group medical, Endorsements as "Requested by the company (Noura Al Ketbi)"; steps work (send to insurer, record reply, raise the charge, credit, mark applied); the charge INV-2026-00128 and credit CN-2026-00129 reached the premium book (129 rows). The vehicle request shows on the staff Fleets page for Harbour with "Asked by Noura Al Ketbi" and "Take it up".
- Isolation: with both company contacts signed in, every staff route (`home`, `crm/*`, `broker/clients`, premiums, group medical, commission, fleets) gives "This page is not part of your account"; another company's policy and download routes are refused; text search of every company page found no commission, producer, margin, another company's name or employee medical claim detail. Dunes contact sees only Dunes data.

**C. Public company requests**: both forms read the sample vehicle list (6 vehicles, AED 538,000.00) and census (8 members, bands, categories); each makes a CRM opportunity (Motor fleet, Group medical) with the task "Prepare the quotation" for Jerome Castillo, due next day.

**D. Bank (`?tenant=zarqan`)**: `#/get-quote/motor`, `health`, `fleet`, `group-medical` and a token link all show "This link is not available"; no company contacts on the sign-in page; a company sign-in word shows the bank sign-in; every broker and client route is off for bank seats; bank Home headline AED 933,730.94 and "4 waiting" unchanged.

**E. Across all**: no "approved" anywhere; every insurer and company reads "Demo"; no horizontal scroll on any page at 390 (about 25 pages); no blank pages, dead clicks or raw ids except finding 12 and the ISO date in finding 3.

## Not walked
Health online journey (PF2, not in this brief), the live AI chat and start screen (EN1/DOC2/AI1 are not on this branch), "Hide amounts" masking beyond the pages seen.
