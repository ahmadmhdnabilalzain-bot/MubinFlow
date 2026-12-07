STATUS: DONE

# DN1: broker data fix (names and clock)

Branch `claude/broker-dn1` (merged with `origin/claude/broker-int` at
5072055d7). Push target only; no pull request, no deploy.

## What changed

1. **Unique person names.** Every person in the broker book (client,
   company contact, group member, prospect) has a unique full name.
   `packages/demo-data/src/broker/names.ts` (`PersonNames`) claims names
   in build order. Clients keep the name drawn for them, contacts are
   claimed after all clients, then members, then prospects. A repeat gets
   a reserve given name (`RESERVE_FEMALE` / `RESERVE_MALE`, never drawn by
   the base lists), so no renamed person pushes out another person's
   original name. Claiming draws no random numbers.
2. **Clock.** Nothing is stamped after `BROKER_NOW` (2026-10-27 10:00).
   Hour bounds for today are tightened in `messages.ts` (chats),
   `premiums.ts` (payments and payment links), `pipeline.ts` (quote share
   and acceptance) and `claims.ts` (medical claim steps, kept in order).
   A motor follow-up confirmed on the day it was filed is marked done no
   later than today (`motor-claims.ts`).
3. **Tests.** New `packages/demo-data/tests/broker-clock-names.test.ts`
   (8 tests): every date-time <= `BROKER_NOW`, past-event days not after
   today, no two different people share a full name, no two clients share
   an email, cli-053 keeps "Faisal Barakat".
4. **Docs.** `docs/broker/DATA.md` has a new "Names and the demo clock"
   section.

## Renamed people (104 records: old -> new, id)

Clients (7), company contacts (2), group members (90), prospects (5).
Only the second and later holders were renamed. cli-053 Faisal Barakat
keeps his name.

| id | old name | new name | kind |
|---|---|---|---|
| cli-010 | Omar Younis | Mohammed Younis | contact |
| cli-014 | Saif Aziz | Mohammed Aziz | contact |
| cli-033 | Yasmin Nasser | Shamma Nasser | client |
| cli-070 | Faisal Barakat | Mohammed Barakat | client |
| cli-078 | Dalia Hashmi | Shamma Hashmi | client |
| cli-084 | Ravi Nasser | Mohammed Nasser | client |
| cli-107 | Khalid Mansoor | Mohammed Mansoor | client |
| cli-117 | Maya Zaman | Shamma Zaman | client |
| cli-120 | Hamdan Khoury | Mohammed Khoury | client |
| mem-004 | Yasmin Barakat | Shamma Barakat | member |
| mem-007 | Priya Darwish | Shamma Darwish | member |
| mem-008 | Anand Nasser | Hamad Nasser | member |
| mem-024 | Daniel Fernandes | Mohammed Fernandes | member |
| mem-032 | Imran Saleh | Mohammed Saleh | member |
| mem-037 | Maya Zaman | Moza Zaman | member |
| mem-040 | Rashid Nasser | Suhail Nasser | member |
| mem-052 | Saif Karam | Mohammed Karam | member |
| mem-056 | Mariam Karam | Shamma Karam | member |
| mem-058 | Saif Aziz | Hamad Aziz | member |
| mem-060 | Mazen Aziz | Suhail Aziz | member |
| mem-069 | Nabil Sabbagh | Mohammed Sabbagh | member |
| mem-070 | Nabil Sabbagh | Hamad Sabbagh | member |
| mem-079 | Walid Nasser | Abdullah Nasser | member |
| mem-084 | Dalia Khoury | Shamma Khoury | member |
| mem-085 | Faisal Barakat | Hamad Barakat | member |
| mem-087 | Salma Barakat | Moza Barakat | member |
| mem-092 | Joanna Qasim | Shamma Qasim | member |
| mem-095 | Yasmin Malik | Shamma Malik | member |
| mem-096 | Joanna Sabbagh | Shamma Sabbagh | member |
| mem-104 | Joanna Rahman | Shamma Rahman | member |
| mem-106 | Yasmin Khoury | Moza Khoury | member |
| mem-120 | Dalia Saleh | Shamma Saleh | member |
| mem-121 | Aisha Fernandes | Shamma Fernandes | member |
| mem-122 | Aisha Fernandes | Moza Fernandes | member |
| mem-124 | Karim Fernandes | Hamad Fernandes | member |
| mem-126 | Omar Younis | Hamad Younis | member |
| mem-129 | Faisal Younis | Suhail Younis | member |
| mem-131 | Daniel Barakat | Suhail Barakat | member |
| mem-135 | Joanna Sabbagh | Moza Sabbagh | member |
| mem-139 | Ravi Haddad | Mohammed Haddad | member |
| mem-149 | Rima Rahman | Moza Rahman | member |
| mem-152 | Yasmin Barakat | Hessa Barakat | member |
| mem-153 | Hana Nasser | Moza Nasser | member |
| mem-155 | Khalid Hashmi | Mohammed Hashmi | member |
| mem-157 | Omar Iyer | Mohammed Iyer | member |
| mem-158 | Hamdan Rahman | Mohammed Rahman | member |
| mem-159 | Priya Rahman | Hessa Rahman | member |
| mem-162 | Priya Khoury | Hessa Khoury | member |
| mem-164 | Layla Aziz | Shamma Aziz | member |
| mem-166 | Omar Saleh | Hamad Saleh | member |
| mem-168 | Maya Zaman | Hessa Zaman | member |
| mem-172 | Daniel Malik | Mohammed Malik | member |
| mem-175 | Salma Farouk | Shamma Farouk | member |
| mem-177 | Sami Fernandes | Suhail Fernandes | member |
| mem-178 | Anand Nasser | Majid Nasser | member |
| mem-179 | Priya Nasser | Hessa Nasser | member |
| mem-185 | Mazen Farouk | Mohammed Farouk | member |
| mem-187 | Faisal Haddad | Hamad Haddad | member |
| mem-189 | Rima Younis | Shamma Younis | member |
| mem-191 | Karim Younis | Abdullah Younis | member |
| mem-201 | Aisha Rahman | Ghada Rahman | member |
| mem-203 | Lina Rahman | Aminah Rahman | member |
| mem-204 | Salma Qasim | Moza Qasim | member |
| mem-207 | Joanna Rahman | Khawla Rahman | member |
| mem-209 | Aisha Rahman | Latifa Rahman | member |
| mem-210 | Dalia Barakat | Ghada Barakat | member |
| mem-211 | Hamdan Barakat | Abdullah Barakat | member |
| mem-212 | Reem Barakat | Aminah Barakat | member |
| mem-213 | Joanna Sabbagh | Hessa Sabbagh | member |
| mem-214 | Maya Sabbagh | Ghada Sabbagh | member |
| mem-215 | Maya Sabbagh | Aminah Sabbagh | member |
| mem-223 | Walid Aziz | Abdullah Aziz | member |
| mem-226 | Walid Farouk | Hamad Farouk | member |
| mem-227 | Mazen Fernandes | Abdullah Fernandes | member |
| mem-230 | Baby Younis | Majid Younis | member |
| mem-233 | Daniel Sabbagh | Suhail Sabbagh | member |
| mem-238 | Rima Haddad | Shamma Haddad | member |
| mem-240 | Faisal Aziz | Majid Aziz | member |
| mem-242 | Saif Nasser | Ahmed Nasser | member |
| mem-244 | Khalid Nasser | Ibrahim Nasser | member |
| mem-245 | Omar Zaman | Mohammed Zaman | member |
| mem-249 | Noor Khoury | Ghada Khoury | member |
| mem-250 | Yasmin Fernandes | Hessa Fernandes | member |
| mem-256 | Mariam Aziz | Moza Aziz | member |
| mem-257 | Dalia Darwish | Moza Darwish | member |
| mem-258 | Tariq Darwish | Mohammed Darwish | member |
| mem-259 | Mazen Hashmi | Hamad Hashmi | member |
| mem-263 | Walid Fernandes | Majid Fernandes | member |
| mem-264 | Ravi Fernandes | Ahmed Fernandes | member |
| mem-266 | Dalia Mansoor | Shamma Mansoor | member |
| mem-268 | Dalia Mansoor | Moza Mansoor | member |
| mem-276 | Yousef Haddad | Suhail Haddad | member |
| mem-278 | Rashid Haddad | Abdullah Haddad | member |
| mem-279 | Khalid Costa | Mohammed Costa | member |
| mem-281 | Daniel Costa | Hamad Costa | member |
| mem-283 | Anand Iyer | Hamad Iyer | member |
| mem-286 | Farah Qasim | Hessa Qasim | member |
| mem-288 | Tariq Qasim | Mohammed Qasim | member |
| mem-291 | Tariq Qasim | Hamad Qasim | member |
| opp-004 | Faisal Malik | Hamad Malik | prospect |
| opp-005 | Imran Mansoor | Hamad Mansoor | prospect |
| opp-006 | Ravi Hashmi | Suhail Hashmi | prospect |
| opp-014 | Anand Khoury | Hamad Khoury | prospect |
| opp-015 | Salma Mansoor | Hessa Mansoor | prospect |

Prospects are opportunities without a client record, identified by
opportunity id (`opp-NNN`). Contact rows give the company id.

## Figures

No count, amount, status, premium, invoice, claim or date changed. A
structural comparison of the whole book against the generator before this
change (names, times and ids set aside) found only name text: an
endorsement description ("Leaver: ...") and the prospect names and notes of six opportunities
that quote a prospect's name. One follow-up `doneOn` date was capped at
today (it was tomorrow). No pinned figure in `DATA.md` moved.

## Checks (final tree, real exit codes)

| Check | Result | Exit |
|---|---|---|
| `packages/demo-data` vitest | 94 files, 935 tests passed | 0 |
| `pnpm -r typecheck` | passed | 0 |
| `pnpm lines` | line length ok (max 80) | 0 |
| apps/web broker unit tests (`tests/unit/broker-*`, `home-broker-model`, `crm-broker*`, `mailmerge-broker`, `tenant-broker`, `hiring-broker-words`, `client-wording`) | 42 files, 611 tests passed | 0 |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | 139 passed, 1 skipped | 0 |
| `node scripts/e2e-shard.mjs golden` (no `GOLDEN_WRITE`) | 2 passed | 0 |

Notes on the runs:
- On the earlier merge (before `5072055d7`), the broker shard had 6
  failures in `broker-fleets` and `broker-compliance`. The same 6 failed
  on `origin/claude/broker-int` without this change, so they were not
  caused by it. They pass on the final merged tree.
- The first golden run timed out on the gm walk (10 min limit, under load).
  It passed alone (5.4 min) and then passed in the full golden run.
- Brief-listed grep (`Barakat|Nasser|Mansoor` in `apps/web/tests`) hits
  only bank and workforce tests. No broker test, spec or doc names a
  renamed person, except `e2e/broker-links.spec.ts`, which names cli-105
  Saif Aziz and cli-081 Dalia Mansoor; neither was renamed.

## Open

- Nothing open for the data fix.
- Demo copy: the new renamed names are fictional, and every company name
  still carries "Demo".
