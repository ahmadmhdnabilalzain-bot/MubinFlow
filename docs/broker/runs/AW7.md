STATUS: DONE

# AW7: end-to-end walk of group medical and fleets (broker edition)

Build: `origin/claude/broker-int` (8cb9dae2b), served with
`E2E_COMPANY=broker E2E_PORT=4517`. Demo clock: Tuesday 27 October 2026.
No product code changed. Playwright, chromium, desktop 1440x900 and phone
390x844. Seats walked: Principal broker (gm), Sales team manager
(manager), Account handler (employee, also Aisha Al Muhairi and Daniel
Whitfield), Back office (George Haddad, signed in from the sign-in page),
and the client Faisal Barakat. Every page error and console error was
listened for: **none on any page, any seat, desktop or phone.**

Two things I could not walk as asked:

- There is no seat for the client of a group medical company. The only
  client seat is Faisal Barakat's household (motor and family medical), so
  "the client of a group company" was not walked. His own cover, documents,
  payments and claims were.
- Group medical has no certificates, member cards, network or benefits
  pages on the broker side (see finding 7). The household's own network,
  benefits and digital cards are on `#/client/cover`.

Screenshots: `docs/broker/look/aw7/` (f01 to f13, plus `p-phone-*`).

## Findings

| # | Step | Seat | Page | What I did | Expected | Saw | Sev | Suggested fix |
|---|---|---|---|---|---|---|---|---|
| 1 | A | gm | `#/broker/clients/cli-001` (Client 360, Harbour) | Joiner, newborn and leaver; sent, recorded reply, "Raise the charge" on each; opened Client 360 | Premium invoices lists INV-2026-00128, INV-2026-00129 and credit note CN-2026-00130 | Still "Premium invoices 5" (the seed ones, up to INV-2026-00098). Book shows 130, back-office Home moved, Client 360 did not (`f01`) | high | Make the Client 360 invoice list read the same list as the premium book, including the `inv-own-*` rows |
| 2 | A | gm | Endorsements tab, Harbour | Read the seed rows | "Invoice" shows the number for rows already invoiced | "Newborn: Baby Younis, Charge invoiced, Invoice: None yet", yet Client 360 lists INV-2026-00098 (AED 498.82, Invoiced); same for Karim Darwish (INV-00097, Paid) and Reem Younis (INV-00096, Credited) (`f02`) | medium | Link the seed endorsements to INV-2026-00096/97/98 so the column shows them |
| 3 | A | gm | `#/bkprem/invoice/inv-own-003` (CN-2026-00130) | Raised the credit for leaver Hana Iyer | A credit note reads "Credited", as the seed INV-2026-00096 does | Status "Paid", Owed 0.00, total -AED 1,259.77 (`f03`) | medium | Give credit notes the "Credited" state |
| 4 | A | gm | `#/bkprem/invoice/inv-own-001`, Policy card | Opened the raised invoice | Plain words | Policy card reads "medical group, renewal-due" (raw state id) (`f04`) | low | Map the state to words ("Medical, group. Renewal due") |
| 5 | A | gm | Census, Harbour (cli-001, 002, 004 checked) | Grouped census rows by relation and age band | One annual premium per band | Same band, two prices: Hana Iyer and Amira Saleh "Employee 41-50" AED 9,520.00, eight others AED 6,630.00; Yousef Sabbagh "31-40" AED 6,630.00 vs 4,930.00 x12; Dunes, Sand also (e.g. Layla Qasim child AED 4,106.00 vs 3,035.00 x21). The leaver credit for Hana then uses 9,520.00, so "Annual premium for the age band" is not the band price (`f07`) | medium | Price from the band table, or show the band the premium was priced at (age at policy start) |
| 6 | A | gm | Census, Harbour | Recorded a leaver (Hana Iyer) and a joiner, no insurer step yet | A request that waits on the insurer does not change cover | Census shows "Left 27 October 2026 (Requested)", "Members in cover" falls 73 to 72 and Annual premium 403,410.00 to 393,890.00 at once; the joiner adds to cover while still "Requested". Her spouse Omar Iyer stays "In cover" (`f12`) | medium | Count cover from "Applied" only (or label the figure "if requested changes apply"); warn when an employee leaves with dependants |
| 7 | A | gm | Group medical company pages | Looked for certificates, member cards, network, benefits | Pages or links for them | Only Census, Add or remove a member, Endorsements, Dates to act on, Upload census. No certificates, cards, network or benefits for a company | medium | Add the four pages, or leave them off the demo script |
| 8 | B | gm | `#/broker-fleets/company%3Acli-001` | Opened Harbour fleet; looked for add a vehicle, remove a vehicle (pro-rata), certificates per vehicle | Those actions | Only "Start fleet renewal". No add or remove vehicle, no pro-rata, no certificate per vehicle. Same on all 18 fleets (`f05`) | high | Build add and remove vehicle with the same pro-rata "Why this figure" as group medical, or tell the owner these are not in the demo |
| 9 | B | gm | Harbour fleet | Pressed "Start fleet renewal" | A renewal quotation with the discount carried, a next step and an owner | "Renewal started on 2026-10-27, Take back" only: ISO date, no quotation, no "who acts next", nothing new on Renewals, Quotations or Home. "Take back" works (`f06`) | medium | Open a renewal quotation carrying 10% and say who acts next |
| 10 | B | gm | All 18 fleets | Checked premium x tier = discount on each | Discount applied and explained | Arithmetic right on all 18 (e.g. Harbour 37,911.00 x 10% = 3,791.10; Barakat 11,344.00 x 8% = 907.52). But it only says "10% multi-car discount at renewal": no rule for why 2 cars is 5%, 3 or 4 is 8%, 12 or 20 is 10%, and the premium shown is before the discount | low | One line under the figure: "10 or more vehicles: 10%" |
| 11 | C | all | `#/broker/fleets/*`, `#/broker/clients`, `#/broker/clients/cli-001` | Scanned text | "9 November 2026" style everywhere | ISO dates shown to people: fleet "Registration ends 2027-04-03", client list "Next end 2026-12-11", Client 360 "Client since 2022-02-19", "Ends 2026-12-26", "Due 2026-01-11", vehicle "registration 2026-10-07" (`f05`, `f05b`) | medium | Use the date formatter the other broker pages use |
| 12 | C | gm, manager, employee, back office | Phone 390: group medical company, fleets, premiums | Measured every link, button and field | 44 px to press | Search boxes 274x42 (group medical company, fleets, premiums); breadcrumb "Home" 32x44; Home to-do and notice rows 26 px tall (5 to 6 per seat) (`f08`, `f08b`). Desktop clean | medium | Make search 44 px; pad the breadcrumb and the Home rows |
| 13 | C | client | `#/client/payments` | Read paid invoice | No bank words | "Bank transfer, 20 October 2026" on paid INV-2026-00084 (`f09`) | low | Use "Paid by card, wallet or instalments", or "Paid by transfer" |
| 14 | C | all | Sign-in page and seat menu | Opened sign-in | Broker seats only | Still lists HR manager, IT manager, Operations manager, "Senior medical account handler" Daniel Whitfield, Fleet manager, Recruiter, Auditor, Chairman (`f10`). Known item 2 on the demo script | low | Filter the list to broker seats |
| 15 | C | gm, manager, employee, back office | Left rail | Looked at nav | Broker work only | People 33, Operations, Pay, Reports still shown with staff badges. Known item 1; not opened | low | Hide for the broker sector |
| 16 | A | gm | `.../cli-001/upload` | Opened Upload census | Plain column names | Shows "emirates_id, visa_expiry, join_date" (all six companies) (`f11`) | low | Show "Emirates ID, visa ends, joining date", keep the file names in a sample line |
| 17 | C | employee, back office | Home to-do | Read to-do | One row per task | "Renewal: Sand Demo Catering LLC" appears twice (`f13`) | low | De-duplicate by client and policy, or add the line of cover |
| 18 | C | client | `#/client/network` | Typed the route the portal's routes file defines | A page | "This page is not part of your account" with Back to Home. Network is inside `#/client/cover` and nothing links to the route | low | Remove the route or redirect to `#/client/cover` |
| 19 | B | gm | Harbour fleet | Read registration dates | Expired registrations flagged | Seven of twenty are before today (e.g. 2026-10-07, 2026-10-12, 2026-10-19) with no flag | low | Flag past registration dates |

## What worked

- **Group medical list (`#/broker-group-medical`)**: six "Demo" companies, each
  with an invented insurer and plan, members, annual premium, cover end,
  "Changes this month" and "Dates to act on". Phone and desktop, no sideways
  scroll. Seats gm, manager, employee and back office all open it.
- **Census**: Harbour 75 in the list, 73 in cover (40 employees + 33
  dependants), 2 left. The sum of member premiums equals the header
  (403,410.00 for Harbour, 312,584.00 for Dunes, 118,014.00 for Sand).
  Emirates IDs masked.
- **Endorsement arithmetic** (days left 46 of 365, VAT 5%, half up to the fils),
  all three correct against my own working:
  - Joiner Layla Demo Joiner, age band 31-40, AED 4,930.00 x 46 / 365 = 621.32;
    VAT 31.07; total **AED 652.39**.
  - Newborn Baby Demo Newborn, child 0-17, AED 2,890.00 x 46 / 365 = 364.22;
    VAT 18.21; total **AED 382.43**.
  - Leaver Hana Iyer, AED 9,520.00 x 46 / 365 = 1,199.78; VAT 59.99; credit
    **-AED 1,259.77**. "Why this figure" shows each step.
- **Forms**: newborn asks "Employee they depend on"; blank name, future or
  bad date of birth are refused with a plain line; a leaver cannot be
  recorded twice; each record says "Endorsement recorded: <name>".
- **Steps and handoff**: Send to the insurer (demo), Record the insurer's reply
  (demo), Raise the charge or credit, Mark as applied. Each states who acts
  next ("Waiting for the insurer's reply (demo)", "Waiting for the back
  office"). Raise the charge now says "Charge invoiced. See it in the premium
  book." (this fixes known item 6).
- **One figure everywhere (back office)**: before, Premiums due AED 115,810.93
  (19 invoices), overdue AED 45,659.25 (6), premium book 127. After raising
  the joiner's charge: Premiums due **AED 116,463.32 (20 invoices)**
  (+652.39), book 128, overdue unchanged at 45,659.25 (6), the Past due page
  unchanged (6), the gm Home overdue unchanged. After all three: book 130
  (INV-2026-00128, INV-2026-00129, CN-2026-00130; the credit does not add to
  "owed"). "Group medical changes to invoice" read 2 once confirmed, 1 after
  one was raised. The account handler's Home carries "Group medical changes
  for me".
- **Changes this month**: Harbour 4 before, 6 after two requests; Endorsements
  tab count follows (4, 5, 6, 7).
- **Refresh**: after a reload the endorsements, the census and the figures
  were all still there (state is kept in the browser tab).
- **Fleets**: 18 fleets (companies and households), 20 vehicles in
  Harbour, 5%/8%/10% discount correct on every fleet. "Start fleet renewal"
  and "Take back" toggle cleanly.
- **Client app (Faisal Barakat)**: Home, cover, claims, payments, documents
  (certificates marked "(SAMPLE)"), messages. Past due AED 26,061.00 on INV-2026-00090
  matches the broker side. Digital card per vehicle on My cover. No sideways
  scroll and no small controls at 390.
- **Wording scan** (about 55 pages per seat): no "approved", no real insurer
  or competitor, every company carries "Demo", compliance words absent, no
  undefined/null/NaN, no cli-/hh- ids shown, no page errors, no blank pages,
  no sideways scroll at 390 on any page walked.
