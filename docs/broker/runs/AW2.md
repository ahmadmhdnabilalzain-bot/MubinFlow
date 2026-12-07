STATUS: DONE

# AW2: claims story walk (broker edition, branch claude/broker-int)

Walked on 7 December 2026 with Playwright (Chromium, 1440 x 900) against
`E2E_COMPANY=broker` on port 4502, branch `claude/broker-aw2` cut from
`origin/claude/broker-int`. No product code was changed. Demo clock read
**Tuesday 27 October 2026, 10:00** on every Home.

Seats: `employee`, `manager`, `gm` and the client (`client:cli-053`, also
`cli-082`, `076`, `062`, `073`, `075`, `094`, `059`, `120`, `041`, `037`,
`066` to read what each claim stage looks like to a client). Every press
named below was made; every address was typed (`#/broker-motorclaims/...`
and `#/broker-claimdesk/...` both resolve, to `#/broker/...` addresses).
State is kept per browser tab only, so each scenario was run in a fresh
tab and Faisal's seat can not see what a staff tab made.

Method note: scenarios A, B and C were made with the new intake on
**OFQ-2026-00035M (Dalia Malik)**, the only way to make a live claim.
The tracker ends of each scenario were also read on seeded claims
(CLM-2026-0001 to 0025 and 0026 to 0043).

## What to know before the table

- Scenario A (garage) has no Closed step at all.
- The medical pages are read-only: nothing moves a medical claim
  except the desk's "Send to insurer".
- Desk, motor pages, medical pages and the client's page do not share
  one status for the same claim.
- Targets use the wrong hours (register: 48, setting: 24).
- The client can not start a motor claim, and a medical claim the client
  sends is lost when they leave the page.

## Steps

| # | Seat | Address | Action | Result | OK / BROKEN / ODD | Detail |
|---|---|---|---|---|---|---|
| 1 | employee | #/broker-motorclaims/intake | Opened page | Redirects/aliases to #/broker/motorclaims/intake; heading "Start a motor claim"; 12 policies listed; breadcrumb is only "Home /"; nav links "Claims" -> #/broker/claimdesk/board | OK | |
| 2 | employee | .../intake | Picked OFQ-2026-00035M (Dalia Malik) | URL becomes #/broker/motorclaims/intake/pol-027. Rules banner: Agency repair; Excess AED 1,000.00 "Excess to be confirmed... applies only if you are at fault"; replacement car covered; roadside not covered | OK | Banner is written in client voice ("Your policy") on the broker page |
| 3 | employee | .../intake/pol-027 | Start the claim | Reader, six photo slots, 3 request choices appear. Submit disabled | OK | |
| 4 | employee | same | Read the sample report | accident date 2026-10-27, report DEMO-AR-2026-9001, plate AD S 9749, fault red; 4 Confirm buttons; "Fault slip colours" legend shows all three meanings with "Placeholder... to be confirmed by the owner" | ODD | Placeholder wording is on screen in front of the handler (and client). Known; owner has not confirmed |
| 5 | employee | same | Pressed 4 x Confirm | Each turns "Confirmed"; "Every field is confirmed." | OK | |
| 6 | employee | same | Add photo x6 | Banner "All six photos are in." Times: front 09:35, rear 09:42, left 09:49, right 09:56, damaged 10:03, odometer 10:10 | ODD | Demo clock is 10:00; the last two photos are stamped 10:03 and 10:10, after "now". Also "Still missing:" list reads "damaged area, close up" as two items (7 names for 6 photos). Each click +7 min |
| 7 | employee | same | Chose Repair my car, Submit the claim | Lands on #/broker/motorclaims/claims/mc-1 "Motor claim MC-0001", "Garage repair", "Excess applies. You pay the excess of AED 1,000.00" (red = at fault) | OK | Claim page never shows the BROKER-STATES words received / sent-to-insurer / registered; only "Submitted 2026-10-27" |
| 8 | employee | mc-1 | Read page | First WhatsApp to client "WhatsApp to the client, 10:31" | ODD | 10:31 is after the 10:00 demo clock; times then step +7 min per click up to 11:20 |
| 9 | employee | mc-1 | "Move to Surveyor inspection" before a garage | Disabled with "Choose a garage first." | OK | |
| 10 | employee | mc-1 | Choose this garage (Layla Demo Motors Agency Workshop, 10 km) | Slots 28 Oct 09:00, 14:00, 29 Oct 10:30, 30 Oct 08:30 and "Ask for a recovery truck" appear; messages to garage, insurer and client | OK | |
| 11 | employee | mc-1 | Ask for a recovery truck | Messages to garage and insurer logged | OK | Button stays (can be asked twice) |
| 12 | employee | mc-1 | Move to Surveyor inspection, Repair order (LPO) issued, Parts ordered, In repair, Ready for collection | Each step turns Done and adds a WhatsApp to the client | OK | The insurer's repair order is recorded by the broker pressing a button, fine as its own step |
| 13 | employee | mc-1 | After Ready for collection | "The repair is finished." No Close button, no Closed step anywhere | BROKEN | BROKER-STATES: garage route ends `closed`. Claim can never be closed. Tracker text on broker page is client voice ("your car") |
| 14 | employee | intake (B) | Intake with "I have paid for the repair", submit | mc-1 "Cash reimbursement". Eligibility: Not eligible "needs the insurer's agreement before the repair, and there was none". Next step "Documents needed". 6 documents Missing. Packet button blocked "the policy does not allow this claim to be paid back in cash" | OK | "The claim" panel shows "- 27 October 2026 -" (blank cells) |
| 15 | employee | mc-1 (B) | Yes, the insurer agreed first | Eligible "Cash settlement is allowed and the insurer agreed first." | OK | |
| 16 | employee | mc-1 (B) | Mark received x6 | Each Received; "All 6 documents are in"; Next step "Documents complete" | OK | |
| 17 | employee | mc-1 (B) | Send packet to the insurer's claims desk | "Packet sent to Ofuq Demo Insurance", ref PKT-MC-0001-01, "Sent 27 October 2026 by the account handler"; Next step "Packet sent: Waiting for the insurer's claims desk" | OK | No client WhatsApp on any B step (only the first one) unlike scenario A |
| 18 | employee | mc-1 (B) | Download the packet (PDF) | A download starts | OK | |
| 19 | employee | mc-1 (B) | Print or share, then Insurer is reviewing | In one run the click on Insurer is reviewing changed nothing after Print or share had been opened; in a second run without opening it, it worked | ODD | Re-test |
| 20 | employee | mc-1 (B) | Insurer is reviewing | "Insurer reviewing on 27 October 2026" Next step "Insurer reviewing" | ODD | Own step but date only, no time (BROKER-STATES wants "its own time") |
| 21 | employee | mc-1 (B) | Insurer paid | "Paid on 27 October 2026"; Next step "Paid: The insurer paid the claim. Tell the client." | ODD | No payout amount is recorded or shown; the three answer buttons stay after paid |
| 22 | employee | intake (C) | Intake "My car is destroyed", submit | mc-1 "Total loss", Next step "Valuation". Payout calculator: insured value AED 71,000.00; less depreciation at 25% -AED 17,750.00; less excess -AED 1,000.00; payout AED 52,250.00 (adds up). Unused premium 353 of 365 days AED 1,815.29. Refund / Transfer choice. Settle blocked listing 3 items | OK | Sentence "Each amount is rounded half up to the nearest fils." is printed twice in "Why this figure". Policy records finance company Sanad Demo Leasing but handler can still press "Not financed" |
| 23 | employee | mc-1 (C) | Not financed | Clearance letter row disappears; certificate and spare keys remain; Next step "Checklist" | OK | |
| 24 | employee | mc-1 (C) | Mark done x2, Refund to the client | Done; Refund shows pressed; Settle enabled | OK | |
| 25 | employee | mc-1 (C) | Mark the claim settled | Next step "Settled"; "Settled 27 October 2026 by the account handler"; "A high priority lead was created to insure the replacement vehicle for Dalia Malik." with "Insure the replacement for Hyundai H1 AD S 9749 / High priority" | OK | No WhatsApp to the client on settle; refund amount (AED 1,815.29) is not carried into any follow-on record |
| 26 | employee | mc-1 (C) | Take back the settlement, settle again, Close the claim | Back to Checklist; re-settle; "Closed 27 October 2026 by the account handler"; Next step "Closed" | OK | Only scenario with a working Close |
| 27 | employee | #/broker/clients/cli-051 | Open the client (after closing) | Client 360 shows "Open claims 0", Claims "0 No claim.", and the replacement lead is not shown | BROKEN | A claim made at the new intake never appears on the client's page, nor in Open claims. Old W1 claims list is separate from motorclaims store |
| 28 | employee | #/broker-motorclaims/claims | Opened the list | 25 claims, All 25 / Open 17, every row links to clm-0NN. Stages: Closed, Ready for collection, In repair, Parts ordered, Repair order issued, Surveyor inspection, Sent to the insurer, Submitted, Paid, Declined, Insurer reviewing, Packet sent to the insurer, Documents complete, Documents needed, Handler checking, Settled, Checklist, Valuation, Registered by the insurer | OK | A claim made at the intake (MC-0001) is not in this list after I came back to it in a new page, see step 27 |
| 29 | employee | clm-004 | Opened Ready for collection (garage) | "The repair is finished." no Close button. Garage panel still offers "Ask for a recovery truck" and four slots on a finished repair | BROKEN | Same as 13: only way to Closed is the seed (CLM-2026-0001 has Closed 2026-10-10 18:00). File: src/broker-motorclaims/Tracker.tsx, flow.ts |
| 30 | employee | clm-011 | Opened Submitted garage claim | Timeline has only "Submitted 2026-10-27 07:00". Page has no way to mark Received / assign handler; Garage choice offered before the insurer is told | ODD | BROKER-STATES wants submitted -> received -> sent-to-insurer -> registered; the claim page only knows the garage steps |
| 31 | employee | clm-012 | Opened Paid cash claim | Timeline Submitted 28 Sep ... Packet sent 3 Oct, Insurer reviewing 4 Oct 19:00, Paid 14 Oct 22:00 each its own time; insurer mails "Packet received", "Payment advice" are separate lines | OK | Insurer is reviewing / Insurer paid / Insurer declined buttons still live on a Paid claim, so a paid claim can be set back. "Paid" shows no payout amount |
| 32 | employee | clm-014 | Opened Declined cash claim | "Declined on 6 October 2026", reason "shared with the client", history kept | OK | |
| 33 | employee | clm-021 | Opened Settled total loss | Payout calculator: 181,500.00 - 18,150.00 (10%) - 500.00 = 162,850.00 (adds up). Unused premium 19 of 365 days AED 281.56. Lead "Insure the replacement for Hyundai Tucson" High priority. Close the claim and Take back the settlement offered | OK | "Vehicle age 1 years" (also "0 years" on clm-025): wrong plural |
| 34 | employee | clm-025 | Opened Registered-by-the-insurer total loss | 214,000.00 - 21,400.00 (10%) - 500.00 = 192,100.00 (adds up). Next step "Valuation". Settle blocked | OK | |
| 35 | gm | #/broker-claimdesk/board | Opened board | Tiles: Open claims 28, To send 7, To call 7, Follow-ups to send 7. Filters All open 28 / To call 7 / To send 7 / With the insurer or garage 17 / Waiting for us 4 / Finished 15 / Motor 25 / Medical 18 (all counts match rows). 43 in the list = 25 motor + 18 medical | OK | Nav item "Claims" goes to #/broker/claimdesk/board; the address as typed (#/broker-claimdesk/board) also works |
| 36 | gm | board | Compared with Home tile | Home (gm) says "Past the insurer follow-up target 10: 2 motor, 8 medical". Board "To call" is 7 (2 motor + 5 medical: 0026, 0028, 0035, 0037, 0043) | BROKEN | Two figures for the same thing, 10 vs 7, on the demo's first and last screens. Files: src/broker-claimdesk/rows.ts vs the Home tile source |
| 37 | gm | board | Medical rows with "Call the insurer" | Targets read 21 March 2026 (CLM-0037), 30 March (0026), 7 April (0028), 26 August (0035), 3 October (0043) against the 27 October demo clock | ODD | Months late; the rest are days late. Medical seed times drift from the demo clock. File: broker-medical-claims/source.ts seed or the desk's medical clock |
| 38 | gm | board | Compared stage words | Desk calls the handler step "Received"; the motor list calls the same step "Handler checking" (0019); motor list "Registered by the insurer" vs desk "Registered" | ODD | Use one word per BROKER-STATES: received, registered |
| 39 | gm | #/broker-claimdesk/claim/clm-011 | Opened Submitted claim | "Not timed", Target None, "Send it to the insurer's claims desk." Tabs Timeline, Send to the insurer, Follow-up | OK | |
| 40 | gm | clm-011 | Tab "Send to the insurer" | Notification to Rania Demo, claims@ofuq.demo.example; subject "Claim notification CLM-2026-0011: OFQ-2026-00095M"; attachments police report, licence, registration card, "Photos, 3 of 6 guided shots Missing"; body complete | OK | "1 items are not in hand" wrong plural |
| 41 | gm | clm-011 | Send without 1 missing | Badge turns "On time", target 29 October 2026, 10:00, "Sent to Ofuq Demo Insurance on 27 October 2026, 10:00. Simulated." Timeline adds "Notification sent to Ofuq Demo Insurance" | OK | Timeline shows the raw staff id "emp-001" as the sender (also on Call logged). File: broker-claimdesk/ClaimTimeline.tsx |
| 42 | gm | clm-011 | "Why this target" | "Target for Ofuq Demo Insurance is 48 hours ... 29 October 2026, 10:00" | BROKEN | Settings say Ofuq has 24 hours to register a claim; the same claim is waiting for registration. Same fault on clm-010 (register, Wahat: 48 h, setting 24 h) and clm-009 (repair order, Wahat: 72 h, setting 48 h). Targets run one step late. File: broker-claimdesk/targets.ts / followup.ts |
| 43 | gm | clm-011 | "Why this figure" | "Claimed is the amount on the claim as reported: AED 16,800.00. The insurer has not paid anything on this claim." | OK | |
| 44 | gm | #/broker-claimdesk/settings | Opened targets | Six insurers x register 24 / repair order 48 / medical decision 72 (Sadaf 96, Hayat 48). Page heading says "Saved" before anything is edited; Changes "No changes yet." | ODD | "Saved" badge on a page nobody edited. Edit opens a text box "24 hours" with Save and Cancel |
| 45 | gm | clm-010 | Follow-up tab; right-hand "Send follow-up" | Nothing happens (clicked twice, state unchanged) | BROKEN | Dead click: the right-hand card button. Same on clm-009 when already on the Follow-up tab; from the Timeline tab it jumps to Follow-up |
| 46 | gm | clm-010/follow | Panel "Send follow-up" | "A follow-up went out on 27 October 2026, 10:00." Message "Call the insurer and log it." Board tile Follow-ups to send 7 -> 6 | OK | Status still "Call the insurer"; no "follow-up sent" line on the Timeline tab |
| 47 | gm | clm-010/follow | Log a call | "27 October 2026, 10:00: Called Wahat Demo Takaful about CLM-2026-0010." Timeline gets "Call logged" | OK | |
| 48 | gm | board | "Send 7 follow-ups" | Follow-ups to send 0, button disappears. To call stays 7 | OK | |
| 49 | gm | #/broker-claimdesk/inbox | Opened inbox | To file (3), Matched to a claim (39); each matched row shows "Matched by reference: CLM-..." and "Open the claim"; reply times all before 10:00 on 27 Oct | OK | |
| 50 | gm | inbox | Chose CLM-2026-0005 for the first to-file item, File | To file (2), Matched (40); row says "Filed by hand: CLM-2026-0005" with "Take back" | OK | Dropdown offers every open claim, including ones for other insurers |
| 51 | employee | #/broker-medical-claims | Opened list | 18 claims, statuses Submitted, Received, Sent to administrator, Being reviewed, Information requested, Declined, Pre-authorisation given, Closed. Every row opens #/broker-medical-claims/clm-0NN. Search box present | OK | |
| 52 | employee | clm-043 | Opened pre-authorisation (Salma Darwish) | "Being reviewed"; client line "The administrator is reviewing your claim."; Claimed AED 43,300.00, Paid Not yet; history Submitted 25 Sep, Received 27 Sep, Sent to administrator 29 Sep, Being reviewed 1 Oct; follow-up "31 October 2026: Chase the administrator for an answer, Later" | ODD | The desk says the target passed on 3 October and "Call the insurer", this page says chase on 31 October (Later). Dates only, no times |
| 53 | employee | all 18 medical pages | Looked for any button | None: the page cannot move a claim (no received, send to administrator, accepted, declined, more information, paid, authorised, closed) | BROKEN | The only mover is the desk's Send to insurer. Nobody can record the administrator's reply in the UI, so the demo can show the tracker only as seed data. File: src/broker-medical-claims/MedicalDetail.tsx |
| 54 | employee | #/broker-claimdesk/claim/clm-027/send | Send to insurer (medical reimbursement, Anand Iyer) | Mail to Zaid Demo, ops@qamar.demo.example, copy claims@wahat.demo.example, reimbursement form, invoices, Emirates ID copy. After send: "On time", target 29 October 2026, 10:00, board row "Sent to the TPA" | OK | Raw staff id "emp-017" on the timeline. Target is 48 h again (setting is 24 h to register) |
| 55 | employee | #/broker-medical-claims/clm-027 | Same claim after the send | Still "Received"; history has no "Sent to administrator" | BROKEN | Desk and medical page disagree about the same claim. Same for motor clm-011: after Send without 1 missing the motor claim page and list still read "Submitted" |
| 56 | employee | clm-036, 038, 039, 042 | Read the four pre-authorisations that are given | "Paid AED 16,808.00" (of 19,100.00), "AED 31,595.00" (of 35,500.00), "AED 40,460.00" (of 47,600.00), "AED 2,400.00" (of 2,500.00) | ODD | A pre-authorisation is shown as "Paid"; per BROKER-STATES it is "authorised". No accepted step before "Pre-authorisation given". File: MedicalDetail.tsx label |
| 57 | employee | clm-026..043 | Read every status line | Client lines are plain ("The treatment has been pre-authorised.", "The administrator has declined this claim. We will explain the reason."). No "approved" anywhere | OK | |
| 58 | employee | clm-032, 037, 026 | Read stale rows | clm-032 Received since 16 Dec 2025; clm-037 and clm-026 Being reviewed since 18 and 26 March 2026; list "Last change" column shows these months | ODD | Dates months before the demo clock |
| 59 | employee | clm-033 | Read follow-up log | "24 October 2026: Update the client on the administrator's reply ... Overdue" on a claim filed 25 October; "27 October 2026: Confirm documents received ... Done" on a claim still Submitted | ODD | A follow-up dated before the claim existed |
| 60 | employee | clm-039, 038 | Read history | Received, Sent to administrator, Being reviewed, Pre-authorisation given all on 27 October (038 also Closed 27 October) | ODD | Four outside steps on one date, dates without times, cannot show "own time" |
| 61 | client (cli-053) | #/client/claims | Opened Claims | "My claims 1": Medical reimbursement, Being reviewed, CLM-2026-0035 Dalia Barakat, Najma Demo Insurance, Filed 18 August 2026, "The insurer's health administrator is looking at it.", Claimed AED 3,260.00 | OK | Agrees with the medical page (submitted 18 Aug, Being reviewed). Client sees no timers, no insurer reference, no follow-up flags |
| 62 | client (cli-053) | #/client/claims | Motor accident | Shows "The motor claim form (client intake) opens here once it is connected. Until then, message your account handler." | BROKEN | The client cannot start a motor claim; the W13a intake is not embedded. Demo claim story from the client's phone is not possible. File: src/broker-portal/pages (Claims page placeholder) |
| 63 | client (cli-053) | #/client/claims | Medical bill, empty Send claim | Form: policy Enhanced Care NJM-2026-00090H, who was treated (4 people), date, amount, attach sample. Empty send gives "Enter the bill amount." | OK | |
| 64 | client (cli-053) | #/client/claims | Filled 1,250.50, attached, Send claim | Row appears: "Submitted, Pending number, Faisal Barakat ... Claim submitted. Your handler checks it today. Latest: Sent from the app." AED 1,250.50 | OK | Wording matches BROKER-STATES |
| 65 | client (cli-053) | #/client/messages then #/client/claims | Left the page and came back | The new claim is gone (list back to 1) | BROKEN | The client's submission is kept only inside the page, not in the book |
| 66 | gm | #/broker-medical-claims, desk board, Client 360 | Looked for the client's new claim | Medical list still 18, desk still 43, Client 360 Open claims 1 | BROKEN | Staff never receive a claim the client sends. (Same state-loss as 65, so the handoff to the claims officer cannot be shown) |
| 67 | client (cli-082, 076, 062, 073, 075, 094, 059, 120, 041, 037, 066) | #/client/claims | Read the client wording per motor stage | Ready to collect "Your vehicle is ready to collect."; In repair "Your vehicle is being repaired."; Inspection "A surveyor is inspecting the damage."; Submitted "Claim submitted. Your handler checks it today."; Being reviewed "The insurer is looking at your claim."; Documents complete "We have all your documents. Next we send the claim."; Documents needed; Valuation "We are working out the value of your vehicle."; Papers needed; Registered "The insurer has registered your claim."; Settled "Your claim is settled." Paid AED 162,850.00 (agrees with staff payout); Closed "This claim is closed." Paid AED 7,100.00 of 7,600.00 | OK | No "Complete" before closed, no "approved", no mention of sent-to-insurer being accepted |
| 68 | client (cli-082, 062, 041) | #/client/claims | Read pre-authorisation and declined rows | Pre-authorisation CLM-2026-0036 shows "Treatment agreement request / Treatment agreed. The insurer has agreed to the treatment." with Paid AED 16,808.00; CLM-2026-0042 closed Paid AED 2,400.00; CLM-2026-0029 "Declined. The insurer declined it. Your handler can explain why." | ODD | "Paid" on a pre-authorisation; the staff page says administrator gave it, client page says insurer agreed; label differs ("Treatment agreed" vs "Pre-authorisation given") |
| 69 | client (cli-120) | #/client/claims | CLM-2026-0019 | "With your handler. Your handler has your claim and is checking it." | ODD | Same claim reads "Handler checking" (motor list), "Documents needed" (claim page) and "Received / Broker: send to the insurer" (desk). Pick one |
| 70 | client (cli-020) | #/client/claims | Opened as Yousef Farouk (has declined claim CLM-2026-0014) | Shell only, empty page: no heading, no text | ODD | Blank page for a client without a household. Not reachable from the demo seat list |
| 71 | client (cli-053) | staff pages (intake, claims, desk, settings, medical, client 360) | Typed each address | "This page is not part of your account" with a link back | OK | Access is correct |
| 72 | employee, manager, gm | intake, list, claim, desk, inbox, medical | Opened each | All open. Settings page: employee refused ("for the principal broker and the sales team manager"), manager and gm open. HR refused on every claims page ("This page is for the broker's staff") | OK | HR can open Client 360 (#/broker/clients/cli-053) though: for the access owner |
| 73 | employee | #/broker-motorclaims/intake | Looked for Faisal Barakat's motor policy OFQ-2026-00084M | The picker offers only 12 policies (all seats). OFQ-2026-00084M is not among them, so the demo client's own claim cannot be started | BROKEN | src/broker-motorclaims/intake/ClaimIntake.tsx:58 `claimablePolicies(book).slice(0, 12)` |
| 74 | employee | mc-1 (A) | Chose the second garage (Oryx Demo Motors Agency Service, 11 km) and the slot 2026-10-28 14:00 | Garage and slot saved: "Slot 2026-10-28 14:00"; messages to garage and insurer logged ("Demo: slot 2026-10-28 14:00 for MC-0001", 10:45) | ODD | Slot and times are raw "2026-10-28 14:00" while other pages write "28 October 2026, 14:00"; message clock 10:38-10:45 is after the 10:00 demo clock |

## Top 10 to fix before the demo

Ordered by what a viewer would see first. Paths are under `apps/web/src`.

1. **Garage claims can never be closed.** `#/broker-motorclaims/claims/mc-1`
   (and clm-004): after "Ready for collection" the page says "The repair is
   finished." with no Close button; Closed exists only as seed data
   (CLM-2026-0001). Likely `broker-motorclaims/Tracker.tsx` and `flow.ts`
   (add the sixth step and a "Close the claim" like the total-loss page
   has in `total-loss/`). Also hide "Ask for a recovery truck" and the
   slots once the repair is finished.
2. **Two numbers for "past the insurer follow-up target".** Home (gm)
   says 10 (2 motor, 8 medical); `#/broker-claimdesk/board` "To call"
   says 7 (2 motor, 5 medical). Likely `home/broker/inbox.ts` (line ~83)
   against `broker-claimdesk/rows.ts`; both must read the same selector.
3. **Follow-up targets use the wrong hours.** `#/broker-claimdesk/claim/clm-011`
   (and clm-010, clm-027, clm-009): after sending, "target 48 hours /
   29 October 2026, 10:00" while `#/broker-claimdesk/settings` says 24 hours
   to register (repair order 48 and shows 72 on clm-009). Likely
   `broker-claimdesk/stage.ts` `stepHours` (lines 83-100) or the step
   chosen for "sent to the insurer". The demo script's "24 hours to
   register" and "target 29 October" can not both be true.
4. **Medical claims can not be moved.** `#/broker-medical-claims/clm-043`
   and all 18: no button for received, sent to administrator,
   accepted, declined, more information, paid or authorised, closed.
   Likely `broker-medical-claims/MedicalDetail.tsx` (add "record the
   administrator's answer" with its own time, as the motor cash page does
   with "The insurer's answer").
5. **Desk and the claim pages disagree after a send.** Desk
   `.../claim/clm-027/send` then `#/broker-medical-claims/clm-027` still
   "Received"; the same on motor clm-011 (`#/broker-motorclaims/claims`
   still "Submitted"). Likely `broker-claimdesk/state.ts` writes its own
   store; make it write the claim's status too
   (`broker-medical-claims/source.ts`, `broker-motorclaims/state.ts`).
6. **The client can not start a motor claim.** `#/client/claims`, "Motor
   accident": "The motor claim form (client intake) opens here once it is
   connected." Likely `broker-portal/pages` Claims page: embed
   `broker-motorclaims/intake/ClaimIntake.tsx`.
7. **A medical claim the client sends vanishes.** `#/client/claims`,
   "Medical bill", send 1,250.50: shows "Submitted ... Pending number";
   go to Messages and back and it is gone; staff never see it (medical
   list stays 18, desk 43). Likely `broker-portal/actions.ts` and
   `state.ts`: write into the medical-claims store.
8. **Intake offers only 12 policies, so Faisal's own motor policy is
   missing.** `#/broker-motorclaims/intake`, all seats: OFQ-2026-00084M not
   listed. `broker-motorclaims/intake/ClaimIntake.tsx:58`
   `claimablePolicies(book).slice(0, 12)`: remove the cap or add a search.
9. **New claims never reach Client 360, and times are in the future.**
   After closing MC-0001, `#/broker/clients/cli-051` says Open claims 0 /
   "No claim" and no replacement-vehicle lead; `broker-client` reads the
   old claim list, not `broker-motorclaims/state.ts`. Message and photo
   times run 09:35 to 11:20 against the 10:00 demo clock (each press adds
   7 minutes): `broker-motorclaims/flow.ts` and the photo stamp in
   `intake/PhotosCard.tsx` should read the demo clock without stepping
   past it.
10. **Words and dates that will be read aloud.** (a) Pre-authorisations
    show "Paid AED 16,808.00" (clm-036, 038, 039, 042): label "Authorised
    amount", `MedicalDetail.tsx`; (b) medical rows with "Call the
    insurer" targets of 21 March, 30 March, 7 April, 26 August, 3
    October 2026 (clm-037, 026, 028, 035, 043) and clm-032 "Received" since
    16 December 2025: re-date the seed in `broker-medical-claims/source.ts`;
    (c) claim CLM-2026-0019 reads "Handler checking" (list), "Documents
    needed" (page), "Received" (desk) and "With your handler" (client): one
    word per BROKER-STATES; (d) staff ids "emp-001"/"emp-017" printed on
    the desk timeline (`broker-claimdesk/ClaimTimeline.tsx`); (e) the
    right-hand "Send follow-up" on the desk claim page does nothing
    when already on the Follow-up tab; (f) "1 items", "1 years", the
    repeated "Each amount is rounded half up" sentence; (g) the
    police-report colour meanings still read "Placeholder ... to be
    confirmed by the owner".

## Checked and fine

Money adds up everywhere it was worked: total loss 71,000.00 - 17,750.00 -
1,000.00 = 52,250.00; CLM-0021 181,500.00 - 18,150.00 - 500.00 = 162,850.00
(the client sees the same Paid figure); CLM-0025 214,000.00 - 21,400.00 -
500.00 = 192,100.00; closed CLM-0001 pays 7,100.00 of 7,600.00. The word
"approved" appears nowhere. The client never sees timers, insurer
references or red flags, and every staff address refuses the client.
Sending to the insurer is never shown as accepted, and in the cash route
the packet, "Insurer reviewing" and "Paid" each carry their own date
(date only, no time).
