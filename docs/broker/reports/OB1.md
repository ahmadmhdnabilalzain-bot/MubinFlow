STATUS: DONE

# OB1: who sees which accounts (broker edition)

Owner's decision, 7 December 2026, 20:10: the sales team manager sees
everything, assigns accounts and shares new leads out; a salesperson sees
only their own leads and clients and what hangs off them; the principal
broker sees everything; finance and back-office seats keep their views.
Built from `origin/claude/broker-int`, pushed to `claude/broker-ob1`
(no pull request, no deploy). The bank (Zarqan) is unchanged: every
piece is gated to the broker company, and the golden shard passes
unchanged.

## What I built

### One rule, one place: `apps/web/src/broker-book/`

| File | Job |
|---|---|
| `staff.ts` | The one table joining staff slots to roster people (below) |
| `rule.ts` | Pure. `seatKind`, `bookOf(viewer, staffing)` with `book.client(id)`, `book.owns(emp)`, `inMyBook(book, record)`, `scopeBook`, `withStaffing`, `refusalFor` |
| `view.ts` | `viewOf(data, state)`: the seat's book from the state alone (Home figures, To-do and bell use it) |
| `hook.ts` | `useBook()`: `book`, `mine(rows)`, `scoped(bookData)`, `canAssign`, `refusal(id)` |
| `state.ts`, `assign.ts`, `audit.ts`, `module.ts`, `kernel.expect.ts` | The module (sector `broker` only): slice `brokerBook` (client producer/handler by client, opportunity owner, log, round-robin cursor), actions `book-assign` and `book-share-out`, audit lines |
| `queue.ts` | `unassignedLeads`: the one list behind the Home queue and the leads page |
| `AssignBox.tsx`, `AssignPanel.tsx`, `NewLeads.tsx`, `words.ts`, `book.module.css` | "Assign to", the client panel, "New leads to assign" with "Share out evenly" |

For the assistant (AI1) and other pages: nothing new is needed beyond
calling the rule. In a component: `const { book, mine, scoped } = useBook()`
from `src/broker-book/hook`; in plain state code: `viewOf(data, state)` from
`src/broker-book/view` (returns `{ book, staffing, me }`). Neither is an
optional module, so `module-boundary` stays green. The sales desk (CRM)
reaches it only through `broker-links/book.ts` (screen half) and
`broker-links/book-rules.ts` (pure half), which keeps `crm-boundary` as it was.

### Seats and people (the table in `staff.ts`)

| Salesperson | Roster person | Slot | Book (clients) |
|---|---|---|---|
| Account handler | Jerome Castillo (the Account handler seat) | AH-01 | 59 |
| Account handler | Aisha Al Muhairi | AH-02 | 61 |
| Producer | Rakib Uddin | PR-01 | 47 |
| Producer | Daniel Whitfield | PR-02 | 35 |
| Producer | Nadia Siddiqui | PR-03 | 38 |

Of the 120 clients, every client has one account handler (AH-01 or AH-02),
so the two handlers split the whole book with no overlap; a producer's
book is the clients they produce. A person who sells nothing holds an
empty book, never the company's. The principal broker (Yousef Al
Hammadi), the sales team manager (Vikram Menon, and the two office
manager seats) and HR/IT see all; the back office (finance officer,
accountant) and the staff seats with their own work keep their views.
No premium, commission or pinned figure was changed (overdue AED 45,659.25
across 6 invoices; commission received 12,315.18).

### Where it applies (a salesperson's rows and figures)

- Clients list, Client 360 (profile, record pages, messages): the data set is
  cut to the book (clients, policies, vehicles, fleets, members,
  endorsements, claims, invoices, payments, links, plans, renewals, messages,
  documents, app invites, consents). Opening another person's client shows
  "This client is in <name>'s book. Ask the sales team manager to reassign
  it." (`data-testid="book-refusal"`); an online buyer nobody holds says "not in
  your book yet".
- Sales desk: leads, contacts, companies, pipeline and its totals, quotations,
  renewals, follow-ups, attachments, timeline (`crm/book-world.ts`, applied
  once in `useCrm`).
- Renewals page and its bands and counts, the desk's renewals list, the
  Client 360 renewals block, the CRM overview's renewals figure.
- Quotations list and a quotation by address (`quoteInBook`).
- Claims desk rows and counts, motor claims, medical claims.
- Messages inbox and one client's conversation.
- Broker Home: the "My work" figures, To-do and bell read the seat's book.
- Cross-sell (Client 360 per client; Home cross-sell figure).

### Assigning (manager and principal broker)

- "Assign to" on a lead, an opportunity (sales desk pages) and a client (Client
  360 panel: producer and/or account handler), with a required short reason;
  one audit line (`people.broker-book-assign`) and one log line each.
- "New leads to assign" queue on the manager's and the principal broker's
  Home (with a tile) and on the leads page: leads with no owner, from the
  online quote journeys and campaigns. "Share out evenly" (round robin,
  fixed order AH-01, AH-02, PR-01, PR-02, PR-03, oldest lead first, the
  cursor carries on) and per-lead assignment.
- The assignee sees the lead at once and gets the task "New lead: <name>".
  An online buyer (client `fnc-n`) goes to the same person with its lead.
- Reassigning a client moves its renewals, quotations, claims and
  messages (they follow the client in every page), and on the desk its
  company, contact, leads, opportunities, renewals and open tasks (the
  desk's `crm/book-effect.ts`, a kernel effect).
- Online leads and buyers start with no owner (before, they went to AH-01).
- Prospect quotations accepted on the desk are owned by the person who
  accepted (before: the first opportunity's owner).

### The demo can switch people

The sign-in page lists, besides the main list (Vikram Menon, Sales team
manager; Jerome Castillo, Account handler), a "Brokerage sales team" group:
Aisha Al Muhairi (Account handler), Rakib Uddin, Daniel Whitfield and
Nadia Siddiqui (Producers). The start screen's Brokerage door (EN1) is not
on `broker-int` yet; when it lands it should list the same group
(`SIGN_IN_SALESPEOPLE` in `broker-book/staff.ts`).
