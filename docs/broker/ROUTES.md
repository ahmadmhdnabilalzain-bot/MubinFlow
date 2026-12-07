# Broker edition: route map of every record page

Session J2. One table in code, `apps/web/src/broker-links/targets.ts`
(`KINDS` for records, `LISTS` for lists), is the source of every link on
every screen. A unit test (`tests/unit/broker-links.test.ts`) checks that
each route and owner below is the one in the table. Open the broker
company at `/?tenant=sahra`.

Most modules own a section `broker-<name>`: `#/broker/<name>` is its
alias (see `demo/route.ts`) and `#/broker-<name>` is the same page.
Pages of the broker shell (clients, compliance, quotes, renewals) have
only the `#/broker/<page>` form. Links are built with `hrefOf`.

## Record pages

| Record | Owner | Route | Seats that may open it | Notes |
|---|---|---|---|---|
| client | broker-clients | `#/broker/clients/<id>` | gm, manager, employee, hr | Client 360 |
| policy | broker-clients | `#/broker/clients/<client>/policy/<id>` | gm, manager, employee, hr | Facts, client, claims, invoices, quotations, vehicles, endorsements |
| vehicle | broker-clients | `#/broker/clients/<client>/vehicle/<id>` | gm, manager, employee, hr | Facts, owner, policies, claims |
| document | broker-clients | `#/broker/clients/<client>/document/<id>` | gm, manager, employee, hr | A sample paper on the client's file (added by J2) |
| quotation | broker-quotes | `#/broker/quotes/<id>` | gm, manager, employee | A draft opens the builder; any other state the read page |
| opportunity | crm | `#/crm/opportunities/<b-id>` or `#/crm/leads/<b-lead-id>` | every staff seat but IT and the read-only board (the broker CRM rule, `crmAccess`) | Broker pipeline; ids carry `b-` (a lead-intake opportunity is a lead) |
| motor claim | broker-motorclaims | `#/broker/motorclaims/claims/<id>` | gm, manager, employee | Routing, garage repair tracker |
| medical claim | broker-medical-claims | `#/broker/medical-claims/<id>` | gm, manager, employee | Reimbursement or pre-authorisation |
| endorsement | broker-group-medical | `#/broker/group-medical/<company>/endorsements` | gm, manager, employee | A row of the company's history, no page of its own |
| premium invoice | broker-premiums | `#/bkprem/invoice/<id>` | gm, manager, employee, hr (not IT) | Figures, instalments, receipts |
| payment link | broker-premiums | `#/bkprem/invoice/<invoice>` | as the invoice | Made and paid on its invoice page (Demo), no page of its own |
| commission statement | broker-commission | `#/broker/commissions/statements/<id>` | gm and the back-office grants | An insurer's monthly statement |
| message thread | broker-comms | `#/broker/comms/client/<client>` | gm, manager, employee | One thread per client; the client id is the thread id |

Records with no page of their own (endorsement, payment link) are shown
as a part of the parent page and link to it; the table says which.
`bkprem` is the section of broker-premiums (a route section is one word,
and `broker/premiums` is not an alias of it).

## Lists (what a figure or a Home tile opens)

| List | Route | Seats |
|---|---|---|
| clients | `#/broker/clients` | gm, manager, employee, hr |
| premium invoices | `#/bkprem/premiums` | gm, manager, employee, hr |
| past due | `#/bkprem/past-due` | gm, manager, employee, hr |
| quotations | `#/broker/quotes` | gm, manager, employee |
| motor claims | `#/broker/motorclaims/claims` | gm, manager, employee |
| medical claims | `#/broker/medical-claims` | gm, manager, employee |
| insurer statements | `#/broker/commissions/statements` | gm, back office |
| expected commission | `#/broker/commissions/expected` | gm, back office |
| due for renewal | `#/broker/renewals` | gm, manager, employee |
| CRM renewals | `#/crm/renewals` | the CRM seats (staff, not IT) |
| client messages | `#/broker/comms/client` | gm, manager, employee |

## Other broker pages (not records)

`#/broker/insights` (gm, manager), `#/broker/compliance/<tab>` (gm,
manager), `#/broker/fleets` and `#/broker/fleets/<key>`,
`#/broker/group-medical` and `#/broker/group-medical/<company>[/tab]`,
`#/broker/docs/scan`, claims desk `#/broker-claimdesk/{board,inbox,claim/<id>,settings}`, `#/broker/docs/onboarding[/<client>]`,
`#/broker/motorclaims/intake[/<policy>]`, `#/broker/quotes/new`
(`?client=<id>` or `?renew=<policy>`), `#/broker/commissions/{overview,
splits,vat}`, `#/broker/comms/templates`, `#/crm/issue` (bind and issue),
the staff page `#/broker-access/clients`, and the client portal
`#/client`, `#/client/cover`, `/claims`, `/payments`, `/documents`.

## Real section of each module (both spellings open the page)

| Module | Real route | Alias |
|---|---|---|
| broker-clients, broker-compliance (shell pages) | `#/broker/clients`, `#/broker/compliance/<tab>` | none (these are the `broker` section) |
| broker-quotes (shell page) | `#/broker/quotes` | none |
| broker-renewals (shell page) | `#/broker/renewals` | none |
| broker-motorclaims | `#/broker-motorclaims/claims` | `#/broker/motorclaims/claims` |
| broker-medical-claims | `#/broker-medical-claims` | `#/broker/medical-claims` |
| broker-claimdesk (claims desk) | `#/broker-claimdesk/board`, `/inbox`, `/claim/<id>`, `/settings` | `#/broker/claimdesk/...` |
| broker-commission | `#/broker-commissions/...` | `#/broker/commissions/...` |
| broker-premiums | `#/bkprem/...` | none (section `bkprem`) |
| broker-insights | `#/broker-insights` | `#/broker/insights` |
| broker-group-medical | `#/broker-group-medical` | `#/broker/group-medical` |
| broker-fleets | `#/broker-fleets` (not `#/broker-fleet`) | `#/broker/fleets` |
| broker-docs | `#/broker-docs/...` | `#/broker/docs/...` |
| broker-comms | `#/broker-comms/...` | `#/broker/comms/...` |
| CRM pipeline | `#/crm/pipeline`, `#/crm/renewals`, `#/crm/opportunities/<id>` | none |

## How a link is made (one rule)

`useLinks()` (`broker-links/useLinks.ts`) returns the href of a record or
null. Null when: the company is not a broker; the seat is a client's or a
support seat (they have their own route maps, so no broker link ever
reaches them); the page's own gate (the "Seats" column) refuses the seat;
or the shell's route guard (`mayOpen`) refuses it. A screen draws a link
only for a non-null href, so no seat is sent to a page that refuses it,
and where a seat may not open the module's page the row falls back to
the client's own record page (client 360 claim and quotation rows).

## Where each link is drawn

| From | To |
|---|---|
| Client 360: policy, vehicle, document rows | the record page above |
| Client 360: claim rows | motor or medical claim page (client's own claim page for HR) |
| Client 360: quotation rows | quotation page (client's own quotation page for HR) |
| Client 360: premium invoice rows (new panel) | invoice page |
| Client 360: messages | the conversation (`Open the conversation`) |
| Policy page | client, claims, invoices, quotations, vehicles, endorsements |
| Vehicle page | owner, policies, claims |
| Motor and medical claim pages | client, policy, vehicle |
| Invoice page | client, policy |
| Quotation page and builder | client, opportunity, policy being renewed |
| Renewals (CRM, broker company only) | client, `Start a renewal quotation` |
| Insights tiles, panels and rows | the list behind each figure; prospect, policy and client names open their pages |
| Home tiles | none for the broker yet: see the J2 report (J1 builds the broker Homes) |
