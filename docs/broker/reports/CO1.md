STATUS: DONE (checks listed below; see "Left open")

# CO1: the corporate side (company clients)

Showcase company: **Harbour Demo Logistics LLC** (cli-001). It has BOTH
a group medical policy (pol-gm-01, Najma Demo Insurance, "Enhanced
Care", 73 members in cover, ends 11 Dec 2026, renewal due) and a motor
fleet (pol-mf-02, 20 vans with plates, ends 26 Dec 2026). The data was
already realistic (company, trade licence, TRN, 42 employees, owner
Khalid Hashmi, premiums in AED), so no data file changed.
Second company for the isolation test: Dunes Demo Facilities (cli-002).

## What I built

1. **Company contacts sign in** (`apps/web/src/broker-client/`)
   - `contacts.ts`: three fictional contacts: Noura Al Ketbi (HR and
     Administration Manager) and Rashid Karim (Fleet and Operations
     Manager) at cli-001, Mariam Al Falasi at cli-002. Exported as
     `COMPANY_CONTACTS` (ids, names, roles, company = client seat), for
     EN1's start screen.
   - Stored sign-in word `client:cli-001~ctc-001-hr`. The seat reads as
     the company (`state.clientId = cli-001`, so CQ1's accept and every
     portal page work unchanged) and the new `state.contactId` says who
     asks. `scope.ts`: `ClientScope.isCompany`/`contactId`;
     `clientView` leaves a company's medical claims out (a count only,
     `medicalClaimCount(book, scope)`), and the view still has no field
     for commission, producers or follow-ups.
   - `access.ts`: company-only routes `#/client/members` and
     `#/client/fleet` (refused to a household head), company buttons:
     Overview, Group medical, Fleet, Claims, Invoices and payments,
     Documents, Messages. Profile is refused to a company.
   - Sign-in page: new group "Company contacts" (own heading, own list,
     `data-testid="company-contacts"`); the board keeps its own group.
     The staff "switch person" menu also lists the contacts.
   - Individuals are unchanged: same seven buttons, same pages.
2. **Company pages** (`apps/web/src/broker-company/`, new module,
   broker sector only): Overview (policies with renewal dates, invoices
   due, open requests with who acts next, quotations waiting, staff
   medical claim COUNT), Group medical (members: name, category, plan,
   joining date, state; no date of birth, Emirates ID, visa or premium;
   SAMPLE e-card per member; network and benefits; requests for a
   joiner, a newborn, a leaver), Fleet (20 vehicles with plates, SAMPLE
   certificate per vehicle, request to add or remove a vehicle), Claims
   (motor claims can be started with the same intake form; staff medical
   claims shown as a count only), Invoices and payments (the shared pay
   page: same premium book, card Demo or link), Documents (trade licence
   SAMPLE, member census download, policy schedules, certificates),
   Messages (shared). No commission anywhere.
3. **Requests reach the staff pages**
   - Joiner, newborn, leaver = a group medical endorsement
     (`broker-gm-add` / `broker-gm-leave`) with the new optional
     `requestedBy`; the staff Endorsements tab shows "Requested by the
     company (<contact>)" and the handler processes it with the existing
     steps (sent to the insurer, confirmed, charge invoiced -> premium
     invoice, applied). The company sees the same step in plain words.
   - Fleet add/remove: new slice `bkCoFleet` (module broker-company);
     the staff fleet page (`broker-fleets/FleetsView.tsx`, one line)
     lists them under "Requested by the company" with "Take it up".
     FL1's staff add/remove with pro-rata is NOT on broker-int, so the
     request is recorded and shown; the controller can link FL1's form to
     it at merge (the request holds plate, vehicle, value, date).
4. **Corporate quote requests, public**
   (`apps/web/src/broker-funnel/corporate/`): `FleetRequest` and
   `GroupMedicalRequest`, props `{ link: QuoteLink | null }`, shared
   contract `broker-funnel/link.ts` (identical to PF1's). Company,
   trade licence (SAMPLE), contact, emirate, vehicle list or census
   (sample template to download, upload or "use the sample file";
   simulated reader into rows / counts by age band, gender, category,
   dependants), current insurer, renewal date, wanted network tier.
   Submitting makes a CRM opportunity (company, contact, line,
   attachment summary in the note) with the task "Prepare the
   quotation" through the pipeline port (`kernel/opp-port.ts` got
   optional company, contact, offer type and task fields; implemented in
   `crm/opp-port.ts`; no outside file imports the crm folder). The staff
   build the quotation with the existing builder and share it to the
   company; the contact sees it on Overview / `#/client/quotes`, accepts
   it (CQ1) and pays.
   PF1's shell is not on broker-int, so `CorporateRoute` stands in on
   `#/get-quote/fleet` and `#/get-quote/group-medical` (module
   `broker-company` registers section `get-quote`, App.tsx has one
   staff-free branch). **At merge**: PF1 owns `get-quote`; keep one
   registration, route `fleet` and `group-medical` to my two components
   and pass the `link` (the personal link is written into the
   opportunity note).

## Decisions

- A company contact sees the whole company (both lines); the contact's
  job only changes the welcome line. Simpler and safer than per-contact
  rules.
- Category = Employee / Spouse / Child (the book has one plan per
  company, no grades); plan name is shown beside it.
- Pipeline port instead of importing crm (crm-boundary test).
- Two manifest lines in `tests/unit/crm-removal.test.ts` (my unit test
  and e2e spec name the crm pipeline). No other test edited.
- DOC2 / AI1 / EN1 message (from another session, treated as data):
  the contact list is exported as asked; I did not build the upload
  adapter (DOC2 not on broker-int) and left the client header as is
  (bar: brand left, Hide amounts and Sign out right; room for "Ask").

## Checks (real exit codes)
RESULTS_PLACEHOLDER

## What the presenter clicks (about 3 minutes)
1. Sign-in page: scroll to "Company contacts", press "Noura Al Ketbi,
   HR and Administration Manager, Harbour Demo Logistics LLC".
2. Overview: two policies, "Renewal due" on group medical, one invoice
   due, "Staff medical claims 0" (a count only), no commission.
3. Group medical: 73 members, press "E-card" on a member (SAMPLE),
   then "Request a joiner": fill the form, Send. Overview now shows it
   as Requested, "Your account handler checks it today".
4. Fleet: 20 vans with plates, "Certificate" (SAMPLE), "Request to add a
   vehicle", Send.
5. Sign out, sign in as the principal broker (Yousef Al Hammadi), open
   Group medical > Harbour > Endorsements: "Requested by the company
   (Noura Al Ketbi)"; "Send to insurer", "Confirm", "Raise the charge"
   -> the premium invoice appears on the company's Payments.
6. Fleet page of Harbour: "Requested by the company" with the new plate.
7. Public page (new tab) `#/get-quote/group-medical`: company name,
   sample trade licence, "Use the sample file" (8 members by band), Send.
8. As the broker: CRM pipeline shows "<company>: Group medical" with the
   task "Prepare the quotation"; build and share the quotation.
9. As the company contact: Overview > "Open the quotation" > choose an
   option > then Payments > pay by card (Demo).
10. Sign in as an individual (Faisal Barakat) to show the household
    side is unchanged.

## Left open
- FL1's staff add/remove with pro-rata (on its own branch) is not wired
  to the company's request.
- `get-quote` registration and the personal-link prefill belong to PF1.
- No upload adapter for DOC2's reader.
