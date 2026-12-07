# Broker edition: de-bank fixers

Owner's decision: the demo is a UAE insurance broker (Sahra Demo
Insurance Brokers), shown to a broker. Nothing a client sees under the
broker may read as a bank. The bank stays exactly as it is (it is the
existing test suite's fixture): every change here gives the BROKER its
own content and leaves the bank's content byte-identical.

Read first: docs/briefs/WORKER-RULES.md, BROKER.md, BROKER-PHASE1.md
(common rules), then the two audits:
`git show origin/claude/broker-d0a:docs/broker/gaps/D0a.md` (demo-data
package, especially sections 0, 10 and 11) and
`git show origin/claude/broker-d0b:docs/broker/gaps/D0b.md` (web app).

## Start

    git fetch origin claude/broker-main claude/broker-f0a \
      claude/broker-f0b claude/broker-db1
    git checkout -B claude/broker-<ID> origin/claude/broker-main
    git merge --no-edit origin/claude/broker-f0a origin/claude/broker-f0b
    pnpm install --frozen-lockfile

Every fixer except DB1 also merges origin/claude/broker-db1 as soon as
DB1 has pushed the content mechanism (check every 10 minutes; merge
again when it moves).

## The one mechanism (built by DB1, used by everyone)

The audit (D0a section 10) shows that a workforce changes only the
WORDS on fixed keys; prose keyed by those keys (job profiles, OKR,
hiring duties, daily tasks, skills, courses) stays bank prose. DB1
adds, in packages/demo-data/src/workforce.ts, an optional content
lookup with a fallback to the shipped table, so the bank, insurer and
construction seeds need no edit:

    content(key, shipped) -> the active workforce's table for key,
                             else shipped

The broker's tables do NOT go in workforce-broker.ts (F0a's file).
They live in packages/demo-data/src/broker-content/<area>.ts, each
area file registering its tables for the workforce id "broker", and
broker-content/index.ts imports every area file (one line each,
append only). DB1 also adds two trade terms through the existing
`term()` lever: client (bank: customer) and office (bank: branch).
Strings that use a tenant word are getters or built inside a function
(tests/words-lazy.test.ts enforces it).

App-side seeds (apps/web/src/demo/data and module seed.ts files) get a
broker variant chosen by the tenant's sector or workforce, in the same
spirit: the bank's object is untouched, the broker's is new.

## Rules for every fixer

- Never edit a bank string in place. Add the broker version beside it
  and pick by workforce or sector.
- Content must read as a real UAE broker of motor and medical cover:
  producers, account handlers, claims officers, renewals, insurers,
  placements, commission, clients. Fictional names; every company
  named carries "Demo"; no real insurer, TPA, hospital, regulator or
  authority name; no compliance claims; British spelling; never
  "approved".
- Regulator items (D0a section 11 point 5): do not invent rules. For
  the broker, use the neutral "the regulator" or switch the item off.
- Prove the bank did not move: the golden shard (no GOLDEN_WRITE) must
  pass unchanged, and the unit tests of every file you touched pass.
- Prove the broker changed: a unit test per area that, with the broker
  workforce active, the old bank strings are gone (for example "New
  customer deposits", "teller", "relationship manager", "branch") and
  the broker strings are present.
- Report docs/broker/reports/<ID>.md per BROKER.md, listing every
  bank string you replaced and its broker version.

## Assignments

| ID | Model | Area (files from the audits) |
|---|---|---|
| DB1 | Sonnet | The mechanism (above), pushed within 20 minutes; then positions: broker words for EVERY job, department and location key (not only the 18 the insurer relabels), job profiles (grades.ts role profiles), daily tasks (work-today.ts). |
| DB2 | Sonnet | OKR and goals: okr.ts (company, department and quarterly objectives, tasks), wp2.ts goal templates, appraisal*.ts goals and wording. |
| DB3 | Haiku | Hiring: wpe-hiring.ts duties, must and nice, wp3.ts requisitions and interviews, wpr-recruiting.ts; app side recruiting/ats words, demo/data/recruiting-cv.ts, talentx/devplan seed, internaljobs and jobboards seeds (relationship manager becomes producer, and so on). |
| DB4 | Haiku | Learning and talent: wpd-talent.ts skills and courses, wpd-templates.ts, learning seeds (broker courses: motor underwriting basics, medical plan benefits, claims handling, complaint handling, anti-money-laundering for brokers stated generally). |
| DB5 | Haiku | Policies, letters and messages: wpe-safety.ts, wpe-policies.ts (add "Conflicts of interest and insurer relationships"), wpe-esign.ts, wpe-messages.ts, wpe-gov-letters.ts, desk-more.ts, mailmerge library; customer becomes client. |
| DB6 | Sonnet | Intel, governance and regulator: intel-* data files, intel-governance-modules.ts (add the broker sector), intel/people and intel/workforce modules OFF for the broker where bank-only (fit and proper exit steps, the bank Emiratisation target), emirati sector target, compliance.ts and pension.ts bank rows, nav keywords and i18n text naming the Central Bank or CBUAE (neutral "the regulator" for the broker). Coordinate nothing with F0a's tenant files: if tenant/say.ts still gives the broker "the Central Bank", note it in your report (F0a owns it). |
| DB7 | Haiku | Office and operations wording: shifts-*.ts, time.ts, intel-ops.ts, wpe-payroll-extras.ts, wp10.ts, fill-requests.ts, pay.ts branch groups, wpg-it.ts; app side shifts (teller), desk/midday seed, postings skills. Brokers have offices (Dubai head office, Abu Dhabi office), not bank branches. |
| DB8 | Sonnet | App-side demo seeds: demo/data/entities-group.ts (the Zarqan identity: names, letterheads, establishment, e-mail domains), helpdesk/seed.ts, projects/seed.ts (treasury becomes a claims or renewals process map), billing/seed.ts, budgets/seed.ts, demo-connectors (tracker, sales), entities/seed.ts, books/recurring, wpe-expiry.ts (add the broker's licence and professional indemnity cover renewals), wpe-erp.ts (premium and commission accounts named for a broker). |
