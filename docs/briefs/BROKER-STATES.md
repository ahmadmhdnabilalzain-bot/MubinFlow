# Broker edition: shared objects, states and who acts next

One vocabulary for every builder whose screens touch these objects.
Use these state names (as labels and as code values) and these
client wordings. A state that waits on someone else NEVER reads as
done: "Submitted" is not "Complete"; "sent to the insurer" is not
"accepted by the insurer". Insurer, health administrator (TPA),
garage and payment provider are outside systems (simulated): a
request to them is a step, their reply is the next step.

## Actors and seats

| Actor | Seat | May act on |
|---|---|---|
| Principal broker | gm | everything; signs off reconciliations |
| Sales team manager | manager | producers' pipeline, quotations, renewals |
| Producer / account handler | employee | own clients: quotations, renewals, onboarding, messages |
| Claims officer | employee (claims department) | claims, insurer follow-ups |
| Back office | finance_officer, accountant | premiums, payments, commission, accounts |
| Client | client (W15a) | own household or company only: accept a quotation, pay, start a claim, upload documents, message the handler |
| Insurer, TPA, garage, payment provider | none (simulated outside systems) | reply to requests |

The client never sees: commission, fees from insurers, producer
splits, internal notes, follow-up timers and red flags, staff, pay,
other clients.

## Objects and states

### Quotation (W12b; W3 takes over on acceptance)
`draft` -> `issued` -> `shared` -> `accepted` | `declined` | `expired`;
editing an issued quotation makes a new version (v2), v1 kept.
- Producer next step after `accepted`: place the cover (W3).
- Client sees: shared: "Your quotation: 3 options, valid until 12 Nov";
  accepted: "You chose option B on 28 Oct. We are arranging your
  cover with the insurer." (never "Your policy is ready").

### Placement and policy (W3, W9b, W2)
`placing` (sent to insurer) -> `cover-confirmed` (insurer replied, cover
note) -> `issued` (policy number) -> `live` -> `renewal-due` ->
`renewed` | `lapsed` | `cancelled`.
- Client sees placing: "Cover being arranged with <insurer>";
  issued: "Your policy is ready" with the certificate once paid.

### Premium and payment (W9b; read by W1, W2, W15b)
`invoiced` -> `link-sent` -> `paid` | `part-paid` (instalments) ->
`overdue`; `credited` or `refunded` after a cancellation.
- `paid` (in full, or the first instalment if the plan allows) makes
  the certificate available and enables "Send app invite".
- Broker sees an overdue premium as a banner on the client (W1) and
  on the renewal row (W2).

### App invite (W15a)
`not-sent` -> `sent` -> `opened` -> `account-ready` -> `signed-in`;
`expired` lets the handler send again. The handler sees which step
the client reached.

### Motor claim (W13a, W13b, W14)
Common: `started` (client draft) -> `submitted` (client) -> `received`
(handler assigned) -> `sent-to-insurer` -> `registered` (insurer
reference) -> route:
- garage: `surveyor-inspection` -> `repair-order-issued` ->
  `parts-ordered` -> `in-repair` -> `ready-for-collection` -> `closed`.
- reimbursement: `documents-needed` -> `documents-complete` ->
  `packet-sent` -> `insurer-reviewing` -> `paid` | `declined`.
- total loss: `valuation` -> `checklist` -> `settled` -> `closed`
  (settling creates the replacement-vehicle lead).
- Client sees submitted: "Claim submitted. Your handler checks it
  today."; sent-to-insurer: "Sent to the insurer on 28 Oct. We will
  tell you when they reply."; never "Complete" before `closed`.

### Medical claim and pre-approval (W6, W14)
`submitted` -> `received` -> `sent-to-tpa` -> `tpa-reviewing` ->
`accepted` | `declined` | `more-information-needed` -> `paid` (claims)
or `authorised` (pre-approvals) -> `closed`.

### Renewal (W2, W12b)
`reminder-45`, `reminder-30`, `reminder-15` (each with channel and
day) -> `renewal-quoted` -> `accepted` -> `paid` -> `renewed`;
`lapsed` after the end date with no renewal.

### Group medical endorsement (W7)
`requested` (by the company's contact or the handler) ->
`sent-to-insurer` -> `confirmed` -> `invoiced` (pro-rata charge) or
`credited` (pro-rata refund) -> `applied`.

### Commission (W9a)
`expected` (on issue) -> `on-statement` -> `matched` | `mismatch` ->
`resolved` (signed off) -> `received`.

## Rules for every handoff

1. After an actor hands an object on, their screen says to whom and
   what happens next.
2. The receiver finds pending work in their Home or To-do (J1 wires
   Homes; each builder exposes a selector "waiting for <seat>").
3. Returns ("more information needed", "declined") keep the history
   and say who acts now.
4. A simulated outside reply is a separate visible step with its own
   time, never merged into the request.
