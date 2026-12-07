# Module defaults for the broker sector

Decided in F0a (7 December). One reader decides whether a module is on:
`enabledIn(config, id, manifests)` in `packages/tenant/src/registry.ts`,
called through `apps/web/src/tenant/modules.ts` (`enabled`, `areaOn`,
`sectionOn`, `itemKindOn`). Navigation, the search palette, the reports
list, Home tiles, the inbox and the bell, and the route guard (the "is
not on for your company" page) all ask it. The scout finding that nothing
reads `sectors:` was checked and is not so: `tests/unit/tenants-three.test
.tsx` (T9) and `tests/unit/tenant-broker.test.tsx` prove it both ways.
A module with no `sectors` is on for every sector.

Answers: **ON** = on with its current data (nothing broker-specific to
add); **ON, needs broker data** = on, and a builder or F0b must give it
broker data; **OFF** = off for the broker (bank or other purpose).

| Module | Title | Sectors today | Broker | Note |
|---|---|---|---|---|
| `absence` |  | all | ON | shared people, pay, time and platform feature |
| `accountant` |  | all | ON | shared people, pay, time and platform feature |
| `acct-split` | Pay to several accounts | [] | **OFF** | pay to several accounts: off for every sector until the company turns it on |
| `airticket` |  | all | ON | shared people, pay, time and platform feature |
| `asks` |  | all | ON | shared people, pay, time and platform feature |
| `assets` | Fixed assets | all | ON, needs broker data | broker fixed assets |
| `assist` |  | all | ON | shared people, pay, time and platform feature |
| `attpay` |  | all | ON | shared people, pay, time and platform feature |
| `audit` |  | all | ON, needs broker data | broker record activity |
| `b6-switches` | Time switches | all | ON | shared people, pay, time and platform feature |
| `bankchan` | Bank channel | all | ON | shared people, pay, time and platform feature |
| `bank-status` | Direct bank payment status | [] | **OFF** | direct bank payment status: off for every sector until the company turns it on |
| `bankfeed` | Bank feeds | all | ON, needs broker data | premium receipts and insurer payments |
| `benchmarks` |  | all | ON | shared people, pay, time and platform feature |
| `benefits` | Benefits and perks | all | ON | shared people, pay, time and platform feature |
| `billing` | Project billing | all | ON, needs broker data | premium invoices and instalments |
| `books` | Books of a small company | all | ON, needs broker data | books of the broker (brokerage income) |
| `budgets` | Budgets | all | ON, needs broker data | broker cost centres |
| `bulkexit` | Bulk settlements | all | ON | shared people, pay, time and platform feature |
| `calsync` |  | all | ON | shared people, pay, time and platform feature |
| `candidateportal` | Candidate portal | all | ON | shared people, pay, time and platform feature |
| `candtags` | Candidate tags | all | ON | shared people, pay, time and platform feature |
| `clock` |  | all | ON | shared people, pay, time and platform feature |
| `commissions` | Agent and broker commission | ["insurer", "broker"] | ON, needs broker data | producer commission plans and insurer statements (F0b commissions) |
| `compoff` |  | all | ON | shared people, pay, time and platform feature |
| `config-versions` |  | all | ON | shared people, pay, time and platform feature |
| `connectors` | Named connectors | all | ON | shared people, pay, time and platform feature |
| `contracts` | Contracts | all | ON, needs broker data | insurer agreements |
| `crm` | CRM and sales | all | ON, needs broker data | clients, leads, quotes (F0b clients and quotes) |
| `dataimport` | Data import | all | ON | shared people, pay, time and platform feature |
| `dayrules` |  | all | ON | shared people, pay, time and platform feature |
| `dedbasis` |  | all | ON | shared people, pay, time and platform feature |
| `demo-connectors` | Demo connectors | all | ON, needs broker data | insurer panel and message connectors |
| `desk` | Daily-work desk | all | ON | shared people, pay, time and platform feature |
| `devices` | Attendance devices | all | ON | shared people, pay, time and platform feature |
| `directory-sync` |  | all | ON | shared people, pay, time and platform feature |
| `docgaps` | Missing documents | all | ON | shared people, pay, time and platform feature |
| `docread` |  | all | ON, needs broker data | registration card, Emirates ID, licence scans |
| `docs` |  | all | ON | shared people, pay, time and platform feature |
| `einvoice` | E-invoicing readiness | all | ON, needs broker data | brokerage invoices with 5% VAT |
| `einvx` | E-invoicing exchange | all | ON, needs broker data | brokerage invoices with 5% VAT |
| `emirati` |  | all | ON, needs broker data | broker staff targets (see F0a report) |
| `engage` | Engagement: surveys and recognition | all | ON | shared people, pay, time and platform feature |
| `entities` |  | all | ON, needs broker data | broker legal entity |
| `esign-provider` |  | all | ON, needs broker data | quotation and policy signing |
| `exitdocs` |  | all | ON | shared people, pay, time and platform feature |
| `exppolicy` |  | all | ON | shared people, pay, time and platform feature |
| `feature-switch` | Feature switches | all | ON | shared people, pay, time and platform feature |
| `filedrop` | Reports by SFTP | all | ON | shared people, pay, time and platform feature |
| `finance-switch` | Finance features | all | ON | shared people, pay, time and platform feature |
| `fleet` |  | all | ON, needs broker data | client vehicles and fleets (F0b vehicles) |
| `forecast` | Revenue forecast | all | ON | shared people, pay, time and platform feature |
| `gexport` | Journal export | all | ON, needs broker data | broker journal |
| `gratacc` |  | all | ON | shared people, pay, time and platform feature |
| `helpdesk` | Customer service and helpdesk | all | ON, needs broker data | client service requests |
| `hirecost` |  | all | ON | shared people, pay, time and platform feature |
| `hireplus` | Hiring extras | all | ON | shared people, pay, time and platform feature |
| `hirepol` |  | all | ON | shared people, pay, time and platform feature |
| `hirestages` | Hiring stages | all | ON | shared people, pay, time and platform feature |
| `home` |  | all | ON | shared people, pay, time and platform feature |
| `hrflags` |  | all | ON | shared people, pay, time and platform feature |
| `insights` | Insights | all | ON, needs broker data | book growth, retention, churn (W10) |
| `intel-governance` |  | all | ON | shared people, pay, time and platform feature |
| `intel` |  | all | ON | shared people, pay, time and platform feature |
| `intel-ops` |  | all | ON | shared people, pay, time and platform feature |
| `intel-pay` |  | all | ON | shared people, pay, time and platform feature |
| `intel-people` |  | all | ON | shared people, pay, time and platform feature |
| `intel-workforce` |  | all | ON | shared people, pay, time and platform feature |
| `internaljobs` | Internal job board | all | ON | shared people, pay, time and platform feature |
| `intranet` | Company news and intranet | all | ON, needs broker data | broker news |
| `it` |  | all | ON | shared people, pay, time and platform feature |
| `item` |  | all | ON | shared people, pay, time and platform feature |
| `jobboards` | Job boards (Demo connectors) | all | ON | shared people, pay, time and platform feature |
| `labour` | Labour: crews, papers and trades | ["sme"] | **OFF** | crews and trades (small and medium company) |
| `labourrules` |  | all | ON | shared people, pay, time and platform feature |
| `learning` | Learning: courses, paths and certificates | all | ON | shared people, pay, time and platform feature |
| `leaveadv` |  | all | ON | shared people, pay, time and platform feature |
| `ledger` |  | all | ON, needs broker data | brokerage income, premium accounts, VAT |
| `loanask` |  | all | ON | shared people, pay, time and platform feature |
| `locationtrail` | Continuous location punching | all | ON | shared people, pay, time and platform feature |
| `mailmerge` |  | all | ON, needs broker data | renewal letters |
| `me` |  | all | ON | shared people, pay, time and platform feature |
| `me-policies` |  | all | ON | shared people, pay, time and platform feature |
| `meetings` |  | all | ON | shared people, pay, time and platform feature |
| `messages` |  | all | ON, needs broker data | client message timeline |
| `messaging-channel` |  | all | ON, needs broker data | client messages (F0b messages) |
| `midmonth` |  | all | ON | shared people, pay, time and platform feature |
| `mileage` |  | all | ON | shared people, pay, time and platform feature |
| `monitor` |  | all | ON | shared people, pay, time and platform feature |
| `nav` |  | all | ON | shared people, pay, time and platform feature |
| `notice-channels` |  | all | ON, needs broker data | renewal reminders |
| `notify-cards` |  | all | ON | shared people, pay, time and platform feature |
| `notify-email` |  | all | ON | shared people, pay, time and platform feature |
| `okr` |  | all | ON | shared people, pay, time and platform feature |
| `ops` |  | all | ON | shared people, pay, time and platform feature |
| `otherpay` | Other payments | all | ON | shared people, pay, time and platform feature |
| `partleave` |  | all | ON | shared people, pay, time and platform feature |
| `parttime` |  | all | ON | shared people, pay, time and platform feature |
| `sales-commission` | Sales commission | ["bank"] | **OFF** | bank relationship-manager statements; producer splits are built in W9 |
| `pay-elements` | Recurring and unit pay | all | ON | shared people, pay, time and platform feature |
| `pay-gate` |  | all | ON | shared people, pay, time and platform feature |
| `pay` |  | all | ON | shared people, pay, time and platform feature |
| `pay-more` |  | all | ON | shared people, pay, time and platform feature |
| `pay-sandbox` |  | all | ON | shared people, pay, time and platform feature |
| `pay-variable` |  | all | ON | shared people, pay, time and platform feature |
| `payables` | Supplier payables | all | ON, needs broker data | insurer remittances, supplier bills |
| `payhist` | Salary history and bank records | all | ON, needs broker data | broker staff pay |
| `payrun` |  | all | ON | shared people, pay, time and platform feature |
| `pension` |  | all | ON | shared people, pay, time and platform feature |
| `people-appraisal` |  | all | ON | shared people, pay, time and platform feature |
| `people-esign` |  | all | ON | shared people, pay, time and platform feature |
| `people-exit` |  | all | ON | shared people, pay, time and platform feature |
| `people-expiry` |  | all | ON | shared people, pay, time and platform feature |
| `people-files` |  | all | ON | shared people, pay, time and platform feature |
| `people-hiring` |  | all | ON | shared people, pay, time and platform feature |
| `people` |  | all | ON | shared people, pay, time and platform feature |
| `people-more` |  | all | ON | shared people, pay, time and platform feature |
| `people-moves` |  | all | ON | shared people, pay, time and platform feature |
| `people-papers` |  | all | ON | shared people, pay, time and platform feature |
| `people-referrals` |  | all | ON | shared people, pay, time and platform feature |
| `people-requests` |  | all | ON | shared people, pay, time and platform feature |
| `people-safety` |  | all | ON | shared people, pay, time and platform feature |
| `people-talent` |  | all | ON | shared people, pay, time and platform feature |
| `people-team` |  | all | ON | shared people, pay, time and platform feature |
| `people-verify` |  | all | ON | shared people, pay, time and platform feature |
| `peopleterms` | Terms, pay terms and categories | all | ON | shared people, pay, time and platform feature |
| `perf-competency` | Competency framework | all | ON | shared people, pay, time and platform feature |
| `perf-feedback` | Continuous feedback | all | ON | shared people, pay, time and platform feature |
| `perf-pip` | Performance improvement plans | all | ON | shared people, pay, time and platform feature |
| `perf-switches` | Performance extras | all | ON | shared people, pay, time and platform feature |
| `perf-values` | Core values | all | ON | shared people, pay, time and platform feature |
| `photo-privacy` |  | all | ON | shared people, pay, time and platform feature |
| `pos` | Point of sale | ["bank", "insurer", "sme"] | **OFF** | a retail till; a broker sells no goods over a counter |
| `postings` |  | all | ON | shared people, pay, time and platform feature |
| `preboarding` | Pre-boarding | all | ON | shared people, pay, time and platform feature |
| `pro` |  | all | ON | shared people, pay, time and platform feature |
| `projects` | Project management | all | ON | shared people, pay, time and platform feature |
| `purchase` | Purchase | all | ON, needs broker data | broker purchases |
| `readersync` | Reader sync | all | ON | shared people, pay, time and platform feature |
| `recon` |  | all | ON, needs broker data | insurer statements and commission |
| `recruiting` |  | all | ON | shared people, pay, time and platform feature |
| `regulated-roles` | Regulated roles | ["insurer", "broker"] | ON | shared people, pay, time and platform feature |
| `reports-ask` |  | all | ON | shared people, pay, time and platform feature |
| `reports-builder` |  | all | ON, needs broker data | broker fields |
| `reports-checks` |  | all | ON | shared people, pay, time and platform feature |
| `reports-cost` |  | all | ON | shared people, pay, time and platform feature |
| `reports-inspection` |  | all | ON | shared people, pay, time and platform feature |
| `reports` |  | all | ON, needs broker data | broker reports |
| `reports-planning` |  | all | ON | shared people, pay, time and platform feature |
| `residency` |  | all | ON, needs broker data | visa-linked cover tracking |
| `resign` |  | all | ON | shared people, pay, time and platform feature |
| `resume` |  | all | ON | shared people, pay, time and platform feature |
| `review360` | 360 feedback and nine-box | all | ON | shared people, pay, time and platform feature |
| `runkey` |  | all | ON | shared people, pay, time and platform feature |
| `sales` | Sales invoicing | all | ON, needs broker data | quotes and invoices on policies |
| `schedule` |  | all | ON | shared people, pay, time and platform feature |
| `second-step` |  | all | ON | shared people, pay, time and platform feature |
| `security-review` |  | all | ON | shared people, pay, time and platform feature |
| `selpay` |  | all | ON | shared people, pay, time and platform feature |
| `session` | Sign-out reminder | all | ON | shared people, pay, time and platform feature |
| `setup-access` |  | all | ON | shared people, pay, time and platform feature |
| `setup-auditor` |  | all | ON | shared people, pay, time and platform feature |
| `setup-erp` |  | all | ON | shared people, pay, time and platform feature |
| `setup` |  | all | ON | shared people, pay, time and platform feature |
| `setup-more` |  | all | ON | shared people, pay, time and platform feature |
| `setup-privacy` |  | all | ON | shared people, pay, time and platform feature |
| `setup-rule-change` |  | all | ON | shared people, pay, time and platform feature |
| `setup-rules` |  | all | ON | shared people, pay, time and platform feature |
| `setup-security-ip` |  | all | ON | shared people, pay, time and platform feature |
| `setup-structure` |  | all | ON | shared people, pay, time and platform feature |
| `setup-wps-route` |  | all | ON | shared people, pay, time and platform feature |
| `shell` |  | all | ON | shared people, pay, time and platform feature |
| `shifts` |  | all | ON | shared people, pay, time and platform feature |
| `sso` |  | all | ON | shared people, pay, time and platform feature |
| `staffing` |  | all | ON | shared people, pay, time and platform feature |
| `stock` | Stock | all | ON | shared people, pay, time and platform feature |
| `streaks` | Attendance streaks and badges | all | ON | shared people, pay, time and platform feature |
| `suspension` | Suspension | all | ON | shared people, pay, time and platform feature |
| `talentx-assess` | Interviews and assessments | all | ON | shared people, pay, time and platform feature |
| `talentx-devplan` | Development plans | all | ON | shared people, pay, time and platform feature |
| `talentx-payprop` | Pay proposals | all | ON | shared people, pay, time and platform feature |
| `talentx-succession` | Succession and talent pools | all | ON | shared people, pay, time and platform feature |
| `talentx-switch` | Talent extras | all | ON | shared people, pay, time and platform feature |
| `talentx-verify` | Background checks | all | ON | shared people, pay, time and platform feature |
| `tasks` |  | all | ON | shared people, pay, time and platform feature |
| `taxreturns` | Tax returns | all | ON | shared people, pay, time and platform feature |
| `tempstaff` | Temp staffing | all | ON | shared people, pay, time and platform feature |
| `time-finish` |  | all | ON | shared people, pay, time and platform feature |
| `time` |  | all | ON | shared people, pay, time and platform feature |
| `timeoff` |  | all | ON | shared people, pay, time and platform feature |
| `uxflow` |  | all | ON | shared people, pay, time and platform feature |
| `uxpeople` |  | all | ON | shared people, pay, time and platform feature |
| `uxshell` |  | all | ON | shared people, pay, time and platform feature |
| `verifyorders` | Background check orders | all | ON | shared people, pay, time and platform feature |
| `videomeet` | Video interview links | all | ON | shared people, pay, time and platform feature |
| `warnings` |  | all | ON | shared people, pay, time and platform feature |
| `wfhagent` |  | all | ON | shared people, pay, time and platform feature |
| `wiring` | Module wiring | all | ON | shared people, pay, time and platform feature |
| `workflow` |  | all | ON | shared people, pay, time and platform feature |
