STATUS: DONE

# DB8: app-side demo seeds for the broker

Branch `claude/broker-db8` (from `claude/broker-main`, with F0a, F0b and
DB1 merged; DB1's content mechanism was used as soon as it was pushed).
No sub-agents were used (BROKER.md). The bank's seed content is
byte-identical; the broker's is new and picked when the data is read.

## How it works

- `apps/web/src/demo/data/by-workforce.ts`: `isBrokerNow()` and
  `byWorkforce(bankList, brokerFn)`. It returns a read-only list under the
  SHIPPED export's name (a Proxy over an empty array that answers from the
  bank's list, or the broker's while `activeWorkforce().seed.id` is
  `broker`). Every importer and every existing test keeps working, and
  nothing is chosen at module load (the tenant is chosen after).
- Package side (`wpe-expiry.ts`, `wpe-erp.ts`) uses DB1's
  `content(key, shipped)` with tables in `broker-content/expiry.ts` and
  `broker-content/erp.ts` (two import lines appended to
  `broker-content/index.ts`).
- Helpdesk builders moved out of `helpdesk/seed.ts` into
  `helpdesk/seed-kit.ts` (plain move, no content change) so the broker
  file can share them without an import cycle.

## What the broker sees now (bank string -> broker version)

Group entities (`demo/data/entities-broker.ts`, picked in
`entities-group.ts`; same ids, same group staff):
- "Zarqan Demo Bank" -> the tenant's own name (Sahra Demo Insurance
  Brokers); subsidiaries -> "Sahra Demo Digital Services FZ-LLC", "Sahra
  Demo Gulf Services LLC", "Sahra Demo Technology Services Pvt Ltd".
- Letterheads: "Demo Tower, Dubai" -> "Head office, Business Bay, Dubai";
  e-mail domain `zarqan.example` -> the workforce's own (`emailDomain`).
- Licence authority "Dubai Economy and Tourism" / "Dubai Internet City
  (sample)" -> "Dubai trade licence (sample)" / "Free zone licence
  (sample)" (no authority named).
- Payroll bank "Zarqan Demo Bank" -> "Marina Demo Bank".
- Cost centres: BNK-OPS "Operations" / BNK-COR "Corporate banking" ->
  BRK-OPS "Operations" / BRK-CLI "Client accounts"; "Support" -> "Client
  support".
- No Arabic written: the Arabic slot repeats the English (existing
  fallback); the main company's Arabic is the tenant identity's.

Helpdesk (`helpdesk/seed-broker.ts`): queues "Customer service" -> "Client
service", "Digital banking support" -> "Claims desk" (keywords: claim,
accident, garage, hospital, reimbursement...). Tickets keep ids, owners,
times and states; subjects now: "Policy certificate not showing online",
"Accident last night: need a claim number", "Garage asks for a repair
approval letter", "Badge printer fault, Al Ain office" (was "Branch card
printer"), "Copy of my policy schedule" (was "Cheque book request"),
"Premium on my invoice is unclear", "Add a new car to our fleet policy"
(was "Wire transfer limit question"), "Complaint: premium charged twice
on our policy", "Request: letter confirming our cover", "Access to the
claims register", "Employment letter for a landlord" (was "for a bank").
Gone: online banking, card, cheque, statement, mortgage, wire transfer,
branch. Requester addresses `*.example` become `*-demo.example`; the
CRM contact links (`customerRef`) are left empty (the broker CRM is W3's).
Canned replies, six articles (reset client app password, report a motor
accident, download your policy certificate...) and the site visit
("Al Ain office, back office", staff badge printer) are the broker's.

Projects and billing (`projects/seed-broker.ts`, `billing/seed-broker.ts`;
ids, owners, hours, rates, dates unchanged): "Treasury process map" ->
"Claims process map"; "Credit review pack" -> "Renewal review pack";
"Payments reconciliation support" -> "Premium reconciliation support";
"Systems migration support" -> "Policy system migration support"; "Credit
policy refresh" -> "Placement guidelines refresh"; "Compliance health
check" -> "Client file and consent review"; "Branch footfall study" ->
"Office footfall study". Clients gain "Demo" (Gulf Harbour Demo Trading,
Falcon Ridge Demo Holdings, Al Noor Demo Logistics). Tasks: "Collect the
client loan files" -> "...client policy files"; "Interview the treasury
team" -> "...claims team"; "Policy committee paper" -> "Guidelines review
paper"; "Sample 25 accounts" -> "Sample 25 client files".

Budgets (`budgets/seed-broker.ts`): a budget line is keyed by the
department's English name, so the broker's lines read `deptLabel(...)` when
read ("Retail and branches" -> the broker's "Motor sales", "Corporate
banking" -> "Medical accounts", "Credit and risk" -> "Claims", and
whatever DB1 sets). Accounts and amounts unchanged.

Sales connector (`demo-connectors/sales-broker.ts`): bank deals ("cash-
management bundle", "payroll accounts", "savings plan", "trade finance",
"deposit scheme") -> motor fleet, group medical, staff medical, van fleet
renewal and family medical deals, each company with "Demo". A broker
pipeline names its own stage ids, so the first two stages ("new",
"contacted") are read as positions 1 and 2 of the pipeline in front of
them (`brokerStage`); the unknown-stage problem row still shows. The
tracker connector needed no change (its titles name no bank thing).

Recurring journals (`books/recurring/seed.ts`): the broker gets the two
templates plus "Licence and indemnity cover release" (6540 / 1120, AED
180.00 a month from January 2027, so nothing is due on the demo clock).
`seedView` knows its id. The bank's seed is unchanged.

Expiry list (`wpe-expiry.ts` + `broker-content/expiry.ts`): two company
rows for the broker only, "Broker licence" (52 days) and "Professional
indemnity cover" (71 days), kind `trade-licence` underneath, so no kind or
shared Record type changed. No authority is named, no requirement stated.

General ledger page (`wpe-erp.ts` + `broker-content/erp.ts`): "Premium
trust account" (2160) and "Commission receivable" (1180), sample codes,
shown on the General ledger page for the broker only.

## Tests added

- `apps/web/tests/unit/broker-db8-seeds.test.ts` (9): bank seeds keep
  their words; with the broker active the bank words (banking, branch,
  teller, treasury, deposit, cheque, loan, Zarqan) are gone from the desk,
  work, entities; broker words present; ids and counts match the bank's.
- `packages/demo-data/tests/broker-db8.test.ts` (4): expiry rows and ERP
  accounts exist for the broker and not for the bank.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0 (final run on this branch; `tsc --noEmit` in
  apps/web again after the last edit: clean).
- `pnpm lines`: exit 1, but only on files I did not touch:
  `packages/demo-data/tests/broker-data.test.ts` lines 126, 127, 155, 161
  (F0b) and `apps/web/src/tenant/workforce.ts:15` (F0a). None in my files.
- demo-data package, whole suite (after merging DB1's positions, whose
  index line I resolved together with mine): 84 files, 870 tests passed.
- Note: my first push of the DB1 merge carried conflict markers in
  `broker-content/index.ts`; fixed in the next commit (all three import
  lines kept), then typecheck (exit 0) and the suites above re-run.
- apps/web unit, 33 files (helpdesk, projects, billing, budgets,
  connectors, recurring, entities, forecast, expiry, module-state, my new
  test): passed after one fix (a module-level `let` that module-state
  rejected was removed).
- Golden shard, no GOLDEN_WRITE: passed (2 tests, 639 s). Golden files
  untouched.
- `leak-bank-hidden` and the new-spec browser checks were not run: no new
  page or route was added, only seed content.

## Left open

- Broker stage ids for the sales connector depend on W3's CRM template; if
  its first two stages are not the first two in order, adjust `POSITION`.
- `tenant/say.ts` regulator wording for the broker is F0a/DB6's, not here.
- Group staff (14 people) keep their bank-free job titles unchanged.
- The `ar` text of every new broker row repeats English (Arabic parked).

## After merging claude/broker-main (13:12)

Clean merge. demo-data suite 84 files, 876 tests passed; my web tests and
module-state passed. `pnpm -r typecheck` exits 1 only on other sessions'
modules now on main (broker-clients, broker-medical-claims: Claim.garage,
PolicyStatus, InvoiceStatus, ClaimStatus); none in DB8 files.
