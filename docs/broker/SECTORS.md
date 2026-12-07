# Modules by sector: what the insurance broker gets

Written by F0c, 7 December 2026. One row per module found by
`kernel/registry.ts` (every `module.ts` under `apps/web/src`). The three
lists below are checked by `apps/web/tests/unit/sectors-doc.test.ts`
against the real answer for `?tenant=sahra`: a module under an "On"
heading must be on for the broker, one under "Off" must be off, and
every module must be named once.

## How a module is hidden, and by what

One reader answers "is this module on for this company": `enabled()` in
`packages/tenant/src/registry.ts`, reached from the web app through
`apps/web/src/tenant/modules.ts`. A module the company's config names
follows the config; otherwise the module's `sectors` key is checked
against the company's sector (a module with no `sectors` is on for all).
Everything the user sees asks that reader, directly or through
`areaOn`, `sectionOn` and `itemKindOn`:

- Navigation, bar, panels and the phone menu ask `areaOn`, through
  `isReachable` (`nav/registry.ts`).
- Search and the palette ask `areasFor`, the same `isReachable`
  (`shell/CommandPalette.tsx`).
- A refused address asks `sectionOn` and shows "not on for your company"
  (`views.tsx`).
- Item pages ask `itemKindOn` (`item/resolve.ts`).
- Home tiles, decisions, the bell and the inbox ask `enabled` and
  `areasFor` (`home/board`, `home/inbox`).
- A page inside a section its module does not own asks `enabled(id)` in
  the page itself (`pay/PayArea.tsx`, `payhist/View.tsx`).

The registry itself is never filtered (a hidden module keeps its data).
The separate Setup switch readers (`talentAreaOn`, `finAreaOn`, ...) only
switch more things off: they never turn on what a sector turned off. The
people and workforce intelligence pages keep their own flags
(`intel/*/flags`), started from the company's profile (see Notes).

The browser check is `e2e/broker-sector-gate.spec.ts`: broker-only
(`broker-comms`) is refused and unsearchable for the bank; the bank-side
modules (`sales-commission`, `bankchan`, `payhist-banks`) are refused and
unsearchable for the broker, and open for the bank.

## States

- **Off**: off for the broker, with the reason.
- **On, but needs broker data**: on for the broker, but its pages are
  empty or show shared sample content until the named broker data lands.
- **On, with its current data**: on for the broker and working with the
  data it has now.


## Off for the broker (6)

Each line: module, folder, manifest sectors, then why it is off.

- `acct-split` (acct-split; sectors: none): Pay to several accounts: its
  `sectors` is empty, so it is off for every sector until a company turns it
  on.
- `bank-status` (bankchan/status; sectors: none): Direct bank payment status:
  its `sectors` is empty, so no sector switches it on, and it needs the bank
  channel.
- `bankchan` (bankchan; sectors: bank,insurer,sme): Bank channel: a salary
  file sent to a bank over the Demo connector. Bank-side by nature; the broker
  pays staff outside it (F0c).
- `labour` (labour; sectors: sme): Crews, papers and trades: for the
  small-company (SME) sector only.
- `payhist-banks` (payhist/banks; sectors: bank,insurer,sme): SWIFT code check
  of bank records: a bank-side page (F0c). The rest of pay history stays on.
- `sales-commission` (pay/commission; sectors: bank): Relationship-manager
  commission statements: a bank plan. The broker uses `commissions` and the W9
  producer splits.

## On, but needs broker data (43)

Each line: module, folder, manifest sectors, then the broker data it needs.

- `assets` (assets; sectors: all): premium billing, brokerage income, 5% VAT
  and ledger postings: W9 back office (accounts for brokerage income and VAT)
- `bankfeed` (bankfeed; sectors: all): insurer statements, expected against
  received commission, producer splits: W9
- `billing` (billing; sectors: all): premium billing, brokerage income, 5% VAT
  and ledger postings: W9 back office (accounts for brokerage income and VAT)
- `books` (books; sectors: all): premium billing, brokerage income, 5% VAT and
  ledger postings: W9 back office (accounts for brokerage income and VAT)
- `budgets` (budgets; sectors: all): book, retention, insurer profitability
  and cash-flow dashboards: W10
- `commissions` (commissions; sectors: insurer,broker): insurer statements,
  expected against received commission, producer splits: W9
- `connectors` (connectors; sectors: all): simulated calls, SMS, email,
  WhatsApp, e-signature and client conversations: W5 (and W6/W14 for claims
  follow-up)
- `contracts` (contracts; sectors: all): a broker has no shop, stock or
  purchasing flow to show yet: it opens empty or with the shared sample until
  W9/W10 add broker lines
- `crm` (crm; sectors: all): client and prospect records, deals and quotes: W1
  client 360, W3 pipeline, W12 quotation builder (the crm folder is reused,
  not forked)
- `demo-connectors` (demo-connectors; sectors: all): simulated calls, SMS,
  email, WhatsApp, e-signature and client conversations: W5 (and W6/W14 for
  claims follow-up)
- `desk-agency` (desk/agency; sectors: all): a broker has no shop, stock or
  purchasing flow to show yet: it opens empty or with the shared sample until
  W9/W10 add broker lines
- `desk-cashflow` (desk/cashflow; sectors: all): a broker has no shop, stock
  or purchasing flow to show yet: it opens empty or with the shared sample
  until W9/W10 add broker lines
- `desk-hiroi` (desk/hiroi; sectors: all): a broker has no shop, stock or
  purchasing flow to show yet: it opens empty or with the shared sample until
  W9/W10 add broker lines
- `desk-quota` (desk/quota; sectors: all): a broker has no shop, stock or
  purchasing flow to show yet: it opens empty or with the shared sample until
  W9/W10 add broker lines
- `docread` (docread; sectors: all): scanning a registration card, Emirates ID
  or licence: W4
- `einvoice` (einvoice; sectors: all): premium billing, brokerage income, 5%
  VAT and ledger postings: W9 back office (accounts for brokerage income and
  VAT)
- `einvx` (einvx; sectors: all): premium billing, brokerage income, 5% VAT and
  ledger postings: W9 back office (accounts for brokerage income and VAT)
- `entities` (entities; sectors: all): premium billing, brokerage income, 5%
  VAT and ledger postings: W9 back office (accounts for brokerage income and
  VAT)
- `esign-provider` (esign-provider; sectors: all): simulated calls, SMS,
  email, WhatsApp, e-signature and client conversations: W5 (and W6/W14 for
  claims follow-up)
- `fleet` (fleet; sectors: all): vehicles under a company or family, fleet
  renewal: W8
- `forecast` (forecast; sectors: all): book, retention, insurer profitability
  and cash-flow dashboards: W10
- `gexport` (gexport; sectors: all): premium billing, brokerage income, 5% VAT
  and ledger postings: W9 back office (accounts for brokerage income and VAT)
- `helpdesk` (helpdesk; sectors: all): simulated calls, SMS, email, WhatsApp,
  e-signature and client conversations: W5 (and W6/W14 for claims follow-up)
- `insights` (insights; sectors: all): book, retention, insurer profitability
  and cash-flow dashboards: W10
- `ledger` (ledger; sectors: all): premium billing, brokerage income, 5% VAT
  and ledger postings: W9 back office (accounts for brokerage income and VAT)
- `messaging-channel` (messaging-channel; sectors: all): simulated calls, SMS,
  email, WhatsApp, e-signature and client conversations: W5 (and W6/W14 for
  claims follow-up)
- `notice-channels` (notice-channels; sectors: all): simulated calls, SMS,
  email, WhatsApp, e-signature and client conversations: W5 (and W6/W14 for
  claims follow-up)
- `payables` (payables; sectors: all): premium billing, brokerage income, 5%
  VAT and ledger postings: W9 back office (accounts for brokerage income and
  VAT)
- `pos` (pos; sectors: all): a broker has no shop, stock or purchasing flow to
  show yet: it opens empty or with the shared sample until W9/W10 add broker
  lines
- `postings` (postings; sectors: all): premium billing, brokerage income, 5%
  VAT and ledger postings: W9 back office (accounts for brokerage income and
  VAT)
- `projects` (projects; sectors: all): a broker has no shop, stock or
  purchasing flow to show yet: it opens empty or with the shared sample until
  W9/W10 add broker lines
- `purchase` (purchase; sectors: all): a broker has no shop, stock or
  purchasing flow to show yet: it opens empty or with the shared sample until
  W9/W10 add broker lines
- `recon` (recon; sectors: all): insurer statements, expected against received
  commission, producer splits: W9
- `reports` (reports; sectors: all): book, retention, insurer profitability
  and cash-flow dashboards: W10
- `reports-ask` (reports/ask; sectors: all): book, retention, insurer
  profitability and cash-flow dashboards: W10
- `reports-builder` (reports/builder; sectors: all): book, retention, insurer
  profitability and cash-flow dashboards: W10
- `reports-checks` (reports/checks; sectors: all): book, retention, insurer
  profitability and cash-flow dashboards: W10
- `reports-cost` (reports/cost; sectors: all): book, retention, insurer
  profitability and cash-flow dashboards: W10
- `reports-inspection` (reports/inspection; sectors: all): book, retention,
  insurer profitability and cash-flow dashboards: W10
- `reports-planning` (reports/planning; sectors: all): book, retention,
  insurer profitability and cash-flow dashboards: W10
- `sales` (sales; sectors: all): premium billing, brokerage income, 5% VAT and
  ledger postings: W9 back office (accounts for brokerage income and VAT)
- `stock` (stock; sectors: all): a broker has no shop, stock or purchasing
  flow to show yet: it opens empty or with the shared sample until W9/W10 add
  broker lines
- `taxreturns` (taxreturns; sectors: all): premium billing, brokerage income,
  5% VAT and ledger postings: W9 back office (accounts for brokerage income
  and VAT)

## On, with its current data (182)

Each line: module, folder, manifest sectors, then what it shows.

- `absence` (absence; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `accountant` (accountant; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `airticket` (airticket; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `asks` (asks; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `assist` (assist; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `attpay` (attpay; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `audit` (audit; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `b6-switches` (b6/switches; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `benchmarks` (benchmarks; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `benefits` (benefits; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `broker-comms` (broker-comms; sectors: broker): Broker client messages (W5):
  the broker book from F0b, timeline of calls, SMS, email and WhatsApp
  (simulated).
- `bulkexit` (bulkexit; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `calsync` (calsync; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `candidateportal` (candidateportal; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `candtags` (candtags; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `clock` (clock; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `compoff` (compoff; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `config-versions` (config-versions; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `dataimport` (dataimport; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `dayrules` (dayrules; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `dedbasis` (dedbasis; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `desk` (desk; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `desk-access` (desk/access; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-asof` (desk/asof; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-bonus` (desk/bonus; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-building` (desk/building; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-concierge` (desk/concierge; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `desk-courier` (desk/courier; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-cover` (desk/cover; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-ctflags` (desk/ctflags; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-dates` (desk/dates; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-dupwork` (desk/dupwork; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-equity` (desk/equity; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-focus` (desk/focus; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-fuel` (desk/fuel; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-ipleak` (desk/ipleak; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-landing` (desk/landing; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-midday` (desk/midday; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-paste` (desk/paste; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-policygap` (desk/policygap; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `desk-remit` (desk/remit; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-residence` (desk/residence; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `desk-safety` (desk/safety; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-space` (desk/space; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-table` (desk/table; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-trees` (desk/trees; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `desk-vendors` (desk/vendors; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `desk-week` (desk/week; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `devices` (devices; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `directory-sync` (directory-sync; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `docgaps` (docgaps; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `docs` (docs; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `emirati` (emirati; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `engage` (engage; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `exitdocs` (exitdocs; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `exppolicy` (exppolicy; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `feature-switch` (feature-switch; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `filedrop` (filedrop; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `finance-switch` (finswitch; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `gratacc` (gratacc; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `hirecost` (hirecost; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `hireplus` (hireplus; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `hirepol` (hirepol; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `hirestages` (hirestages; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `home` (home; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `hrflags` (hrflags; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `intel` (intel; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `intel-governance` (intel/governance; sectors: all): Works on the broker's
  own 31 seats and positions (F0a, DB1).
- `intel-ops` (intel/ops; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `intel-pay` (intel/pay; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `intel-people` (intel/people; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `intel-workforce` (intel/workforce; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `internaljobs` (internaljobs; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `intranet` (intranet; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `it` (it; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `item` (item; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `jobboards` (jobboards; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `labourrules` (labourrules; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `learning` (learning; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `leaveadv` (leaveadv; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `loanask` (loanask; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `locationtrail` (locationtrail; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `mailmerge` (mailmerge; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `me` (me; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `me-policies` (me/policies; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `meetings` (meetings; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `messages` (messages; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `midmonth` (midmonth; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `mileage` (mileage; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `monitor` (monitor; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `nav` (nav; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `notify-cards` (notify/cards; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `notify-email` (notify/email; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `okr` (okr; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `ops` (ops; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `otherpay` (otherpay; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `partleave` (partleave; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `parttime` (parttime; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `pay` (pay; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `pay-elements` (pay/elements; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `pay-gate` (pay/gate; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `pay-more` (pay/more; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `pay-sandbox` (pay/sandbox; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `pay-variable` (pay/variable; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `payhist` (payhist; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `payrun` (payrun; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `pension` (pension; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `people` (people; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `people-appraisal` (people/appraisal; sectors: all): Works on the broker's
  own 31 seats and positions (F0a, DB1).
- `people-esign` (people/esign; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-exit` (people/exit; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-expiry` (people/expiry; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-files` (people/files; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-hiring` (people/hiring; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-more` (people/more; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-moves` (people/moves; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-papers` (people/papers; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-referrals` (people/referrals; sectors: all): Works on the broker's
  own 31 seats and positions (F0a, DB1).
- `people-requests` (people/requests; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `people-safety` (people/safety; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-talent` (people/talent; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-team` (people/team; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `people-verify` (people/verify; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `peopleterms` (peopleterms; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `perf-competency` (perf/competency; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `perf-feedback` (perf/feedback; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `perf-pip` (perf/pip; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `perf-switches` (perf/switches; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `perf-values` (perf/values; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `photo-privacy` (photo-privacy; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `preboarding` (preboarding; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `pro` (pro; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `readersync` (readersync; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `recruiting` (recruiting; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `regulated-roles` (regulated-roles; sectors: insurer,broker): Record keeping
  only: two sample role entries in the Sahra pack (principal broker, head of
  finance).
- `residency` (residency; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `resign` (resign; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `resume` (resume; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `review360` (review360; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `runkey` (runkey; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `schedule` (schedule; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `second-step` (second-step; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `security-review` (security-review; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `selpay` (selpay; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `session` (session; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `setup` (setup; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `setup-access` (setup/access; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `setup-auditor` (setup/auditor; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `setup-erp` (setup/erp; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `setup-more` (setup/more; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `setup-privacy` (setup/privacy; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `setup-rule-change` (setup/rule-change; sectors: all): Works on the broker's
  own 31 seats and positions (F0a, DB1).
- `setup-rules` (setup/rules; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `setup-security-ip` (setup/security; sectors: all): Works on the broker's
  own 31 seats and positions (F0a, DB1).
- `setup-structure` (setup/structure; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `setup-wps-route` (setup/wps-route; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `shell` (shell; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `shifts` (shifts; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `sso` (sso; sectors: all): Works on the broker's own 31 seats and positions
  (F0a, DB1).
- `staffing` (staffing; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `streaks` (streaks; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `suspension` (suspension; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `talentx-assess` (talentx/assess; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `talentx-devplan` (talentx/devplan; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `talentx-payprop` (talentx/payprop; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `talentx-succession` (talentx/succession; sectors: all): Works on the
  broker's own 31 seats and positions (F0a, DB1).
- `talentx-switch` (talentx/switch; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `talentx-verify` (talentx/verify; sectors: all): Works on the broker's own
  31 seats and positions (F0a, DB1).
- `tasks` (tasks; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `tempstaff` (tempstaff; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `time` (time; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `time-finish` (time/finish; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `timeoff` (timeoff; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `uxflow` (ux/flow; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `uxpeople` (ux/people; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `uxshell` (ux/shell; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `verifyorders` (verifyorders; sectors: all): Works on the broker's own 31
  seats and positions (F0a, DB1).
- `videomeet` (videomeet; sectors: all): Works on the broker's own 31 seats
  and positions (F0a, DB1).
- `warnings` (warnings; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `wfhagent` (wfhagent; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `wiring` (wiring; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).
- `workflow` (workflow; sectors: all): Works on the broker's own 31 seats and
  positions (F0a, DB1).

## Notes

- **Staff modules** (people, time, pay, hiring, learning, appraisal and
  the rest) run on the broker's own workforce (31 seats, F0a) with the
  broker's positions and departments (DB1). Their hard-coded bank
  wording is the job of the phase 1b fixers; this table says what is on,
  not that every sentence is already broker wording.
- **HR intelligence profile.** The broker company opens the Emiratisation,
  workforce, operations and people settings on its own profile
  (`broker`): no bank or insurer sector target, and the Central Bank
  fit-and-proper exit steps (`exit.regulated`) off. The profile buttons
  list `broker` in the broker company only, so the bank's pages keep the
  buttons they had.
- **Not modules yet.** `motorclaims` and `quotebuilder` are logic only (no
  `module.ts`): when W12b and W13a add one, add a row here (the test
  fails until they do).
- **Defaults of the other sectors do not change.** The bank, insurer and
  SME demos keep `bankchan` and the bank records page on; the bank keeps
  `sales-commission`.
