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

## Tests that changed their expectation (a rule change, not a loosening)

Where a test counted rows or named records for the employee (salesperson)
seat under the old "everyone sees everything" rule, the check is as strict as
before but reads the new rule. Nothing was skipped, weakened or deleted; no
file under `e2e/golden` was touched.

Unit tests:
- `broker-lk1-wording.test.ts`: the employee seat's first slot (PR-01) is now
  Rakib Uddin (emp-018), not Jerome. `NAMES` gains emp-018 and
  `byName("employee")` expects that person; AH-01 is still Jerome.
- `broker-links.test.ts` is unchanged: its check that the two slot tables
  agree passes because `broker-links/text.ts` (`SLOT_ROSTER`) and
  `broker-compliance/format.ts` (`SLOT_PERSON`) carry the new people
  (`crm/broker-seed.ts` now imports the one table, `broker-book/staff.ts`).
- `crm-removal.test.ts`: manifest entries, each with a reason, for the files
  that name the sales desk (`home/broker/BrokerHome.tsx` and my three tests).
- `module-wiring-doc` (docs/specs/module-inventory-map.md): the new module
  `broker-book` is named.

Browser specs (employee seat):
- `broker-claimdesk.spec.ts`: gm and manager keep "Open claims: 28 / To call:
  7"; the employee now sees their own clients' claims, with the figures worked
  out from the same rows (`rowsOf`/`countsOf`) for the account handler AH-01.
- `broker-clients.spec.ts`: the employee opens a client list, overdue
  client and profile from Jerome's own book (the sample client and the overdue
  client are chosen from his clients), instead of Tariq Aziz.
- `broker-links.spec.ts`: for a page about one client the employee signs in as
  the account handler who holds it (Jerome or Aisha).
- `broker-funnel.spec.ts`: an online lead and buyer have no owner until the
  manager gives them out, so the two "staff side" tests read them as the
  manager (before: the employee, to whom they were hard-wired).
- `broker-cr1.spec.ts`, `broker-qx1.spec.ts`: the employee signs in as the
  salesperson who owns the opportunity or the accepted quotation.

## Checks (foreground or polled to the end; real exit codes)

CHECKS_PLACEHOLDER

## What the presenter clicks

1. Sign-in page. Main list: Vikram Menon (Sales team manager), Jerome Castillo
   (Account handler). Group "Brokerage sales team": Aisha Al Muhairi (Account
   handler), Rakib Uddin, Daniel Whitfield, Nadia Siddiqui (Producers).
2. As a customer open the motor link (`#/get-quote/motor`), fill the form and
   pay (the demo's card step). This makes an online lead and a new client with
   no owner.
3. Sign in as Vikram Menon. Home: the tile "New leads to assign" and the queue
   "New leads to assign (1)". Click "Share out evenly", or pick Aisha Al
   Muhairi on the lead and press "Assign". (The same queue is on Insurance,
   Leads.)
4. Sign in as Aisha Al Muhairi (61 clients). Leads shows the lead; the
   follow-ups list has the task "New lead: <name>"; Clients shows the new
   client. Sign in as Jerome Castillo (59 clients): neither is there.
5. As Aisha open a client of Jerome's from the address bar (any `cli-` id in
   Jerome's list): "This client is in <name>'s book. Ask the sales team
   manager to reassign it."
6. As Vikram open Clients, any client, panel "Assign to": pick a producer
   and/or an account handler, give a reason, press "Assign to". Sign in as that
   person: the client, its renewals, quotations and claims are there; sign
   in as the old holder: they are gone. The audit trail has one line each.
7. Compare Renewals, Quotations, Claims desk, Messages and the pipeline totals
   between Vikram (all) and one salesperson: the counts equal the rows.
8. Rakib Uddin (producer, 47 clients) and Nadia Siddiqui (38) show a smaller
   book than the account handlers.

## Open points

- BK2's commission-in-pay (`broker-paycom/model.ts` `SLOT_PERSON`) pays each
  slot's commission to a different roster person than the salesperson who signs
  in for that slot. I did not touch pay: the pay run's figures stay as BK2 left
  them. Aligning the two tables is a follow-up (it would move who is paid).
- Company quote requests from the client app (CO1) still make an opportunity
  owned by emp-017 (`DESK_OWNER`); the manager can reassign it on the
  opportunity page. They are not in the "New leads" queue (it lists leads).
- The start screen's Brokerage door (EN1) is not on `broker-int` yet; it should
  list the same group (`SIGN_IN_SALESPEOPLE`). The in-app "switch person" menu
  is unchanged.
- The words of "Assign to" and the queue are English only (Arabic is parked by
  the owner for the broker pages, as for the rest).
- Pre-existing, not mine: `e2e/broker-campaigns.spec.ts` "create and send a
  campaign..." fails on the `broker-int` tip (3cb9e573b) before my branch: it
  waits for the text "Sent here, simulated", and the page says "Demo: nothing
  was sent".
