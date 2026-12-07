STATUS: DONE

# DB1: content mechanism and positions

Branch `claude/broker-db1` (from broker-main plus F0a and F0b).
The mechanism was pushed first (commit "DB1: per-workforce content
mechanism"); the positions work followed.

## Mechanism (for DB2 to DB8)

- `packages/demo-data/src/content-registry.ts` (no imports, so no
  cycle): `registerContent(id, key, table)`, `registeredContent`,
  `registeredKeys`. A second registration of the same id and key
  throws `DEMO_CONTENT_TWICE`.
- `workforce.ts`: `content<T>(key, shipped)` returns the active
  workforce's table for `key`, else `shipped`. Call it inside a
  function, never at module load. New `Term(key)` (capitalised) and
  exported `TermKey`. New terms `client` (bank: customer) and
  `office` (bank: branch); the broker seed sets client and office.
  Bank, insurer, construction need no edit.
- `broker-content/index.ts`: one `import "./<area>";` line per area
  file (append only). Area files call
  `registerContent("broker", key, table)`. Tables with a tenant word
  are functions or getters (words-lazy passes).
- A registered key `labels` is merged over the seed's labels by
  `install()`, so an area can add job, department and office words.
- Keys in use: `labels`, `roleProfiles` (a function returning the
  `[purpose, duties]` table), `dailyTasks`, `workProjects`.
  Suggested keys for others: `okrCompany`, `goalTemplates`, `duties`,
  `skills`, `courses`.

## Positions (broker-content/positions.ts)

Read sites changed: `grades.ts` (`ROLES` now picks via `content`),
`work-today.ts` (`BY_JOB` and `PROJECTS` via `content`). Shipped
tables are untouched.

Labels added (all other keys already had a broker word in
workforce-broker.ts): dept.compliance "Compliance and client checks";
dept.fin "Finance and commissions"; job.finance-manager "Finance and
commissions manager"; job.accountant "Commission accountant";
job.compliance-officer "Compliance and conduct officer".

Role profiles: all 22 job keys now have broker purpose and duties
(for example teller: "Serves customers at the counter with cash and
payments." becomes "Sells motor cover: finds the client's needs,
compares insurers' quotes and places the policy."; credit-analyst:
"Studies credit applications..." becomes "Helps clients through a
claim..."; branch-manager: "Runs one branch..." becomes "Leads one
sales team..."; relationship-manager: corporate clients and credit
packs become company clients' medical cover and census/quote
requests; payments-officer: "payments leave" becomes premium
collection and passing premiums to insurers).

Daily tasks: five tasks for each of the 22 jobs, for example "Balance
the till at close" becomes "Send the motor quotes requested yesterday";
"Open new savings accounts on the list" becomes "Send the policy
documents on the list"; "Review the AML alert queue" becomes "Review
the consent records due"; "Check the nostro statement" becomes "Check
the insurer statement against our records". Goal numbers 1 to 3 are
kept; DB2 owns the goal titles they link to.

Projects: "October month-end close" becomes "October premium and
commission close"; "Corporate onboarding review" becomes "Medical
client onboarding review"; the core upgrade and office refit names
already follow term() and placeShort().

## Tests and exit codes

- `tests/content-mechanism.test.ts` (fallback, broker table, twice
  registration, terms) and `tests/broker-positions.test.ts` (broker
  profiles and tasks carry none of: deposit, teller, counter, till,
  cash, savings, credit, loan, AML, KYC, nostro, cheque, branch,
  customer, relationship manager, regulator; the bank's strings are
  byte-identical).
- `cd packages/demo-data && npx vitest run`: exit 0, 83 files, 866
  tests (incl. words-lazy, barrel-frozen, workforce-broker).
- `pnpm -r typecheck`: exit 0.
- web unit tests reading these tables (38 files): 35 pass; 1 fails,
  `crm-removal.test.ts` ("a stray one"): it also fails on the base
  without my changes (apps/web/src/quotebuilder/quotation.ts is an
  unlisted registration, from the W12b merge). Not mine.
- `pnpm lines`: exit 1 from two lines NOT in my files:
  `packages/demo-data/tests/broker-data.test.ts:161` and
  `apps/web/src/tenant/workforce.ts:15` (both on the base).
- Golden shard / e2e: NOT run (my change touches only demo-data
  tables and a read-site; bank outputs are asserted byte-identical in
  the unit test). Left for the controller's merge check.

## Open

- Role profile KPIs still come from the bank's KPI library (wp2, DB2).
- `fill-seats.ts` SEAT_NAMES gate is not changed (not in DB1's scope).
- No sub-agents were used (BROKER.md rule overrides the
  parallel-agents preference).
