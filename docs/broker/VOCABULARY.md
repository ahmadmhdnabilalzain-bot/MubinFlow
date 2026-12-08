# Broker vocabulary (sales desk)

One line per term: the word the broker edition uses, then the words it
replaces. Gated to the broker (`state.crm.sector === "broker"`, or a
`.b` twin key in the CRM words files); the bank keeps its own words.
Owner: FX9. A page title, its navigation entry and its tab say the same
word. Other fixers and the demo script use these words.

| Word used | Words it replaces | Where |
|---|---|---|
| Sales overview | CRM overview, CRM and sales, Overview | nav, page title (`core.ov.title.b`) |
| Leads | (unchanged) | nav, page |
| Pipeline | Sales pipeline (nav only; the page was already Pipeline) | nav, page |
| Quotations | (the broker quotation register, `#/broker/quotes`) | nav, page |
| Pipeline quotations | Quotations (the sales desk's list, `#/crm/quotes`) | nav, page (`quo.title.b`) |
| qt-002 (the quotation number, one per quotation) | Q-002 on the sales desk | `broker-seed.ts` ref is the broker id |
| Shared with the client | Sent (sales desk) | status, both lists |
| Issued | Signed off (sales desk) | status, both lists |
| Declined | Rejected (sales desk) | status, both lists |
| Open quotations | (a draft or one waiting for the client; never an accepted one) | chip |
| Accepted | (own chip) | chip |
| Renewals | Due for renewal, Pipeline renewals (the desk) | nav, page |
| Renewals desk / Renewals list | the two pages of one place | view switch on both pages |
| Follow-ups and calls | Sales activities, Activities, Follow-ups (tasks and calls) | nav, page (`act.title.b`) |
| Quotation follow-ups | Follow-up nudges, Follow-ups (sent quotations with no answer) | nav, page (`nud.title.b`) |
| Sales reports | Reports (tab) | nav, page |
| Invoiced clients | Clients (the second page, `#/sales/customers`) | nav, page |
| Clients | (only the book of clients, `#/broker/clients`) | nav, page |
| Inbox | Tasks (the Home list the rail's Inbox opens) | nav, page title, Home row |
| Notices | Announcements | Home row |
| Download PDF | Download (a second, text download beside it) | page headers, lists |

## Navigation rule

The Insurance sub-nav is the one level of navigation for the sales
pages. The CRM's own tab row (Overview, Leads, Contacts ...) is not
shown in the broker edition; the bank keeps it.

## Headers and counts

- No default "Open" mark on a page that has no state of its own.
- A list shows its count in the chips and the foot, once. No round badge
  in the card, no "N in the list" beside the title, no lone "N in this
  list" card.
- One download button ("Download PDF"); no text "Download" beside it.
