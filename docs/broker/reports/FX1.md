STATUS: DONE

FX1 fixes AW9 findings 1 to 12 on `claude/broker-fx1` (from
`claude/broker-int` c312198b). Findings 13 and 14 were not touched.
Pictures: `docs/broker/look/fx1/` (12 pages at 1440 and 390 wide).
New tests: `apps/web/tests/unit/broker-fx1.test.ts` (11 tests) and
`apps/web/e2e/broker-fx1.spec.ts` (8 tests, shard `broker`, listed in
`e2e/shards.d/broker-fx1.json`; also listed in the crm-removal registry).

## Per finding

1. **Cards keep their order.** `broker-funnel/price.ts`: the order is
   set from the base price (no extras); ticks change that card's total
   only. `withBadges` tags the cheapest card "Cheapest with your
   extras" when it is not the first card (word in `words.ts`).
   Checked: unit (order with ticks, badge) and e2e (tick first and
   last card, order equal); picture 01.
2. **Follow-up task created.** `useJourney.ts` `saveCar` now sends the
   lead with the saved quote, so the CRM step creates "Follow up the
   unfinished online quote" for the handler, due the next working day
   (`days.ts` `nextWorkingDay`, Sat/Sun skipped). The task id is per
   journey, so a reload or the payment link does not double it. The
   staff page line now says when it appears. Checked: unit
   (`nextWorkingDay`), e2e (exactly one task, after reload); picture 02.
3. **Not-finished list.** `Unfinished.tsx`, new `seen.ts`: date through
   `formatDate` ("27 October 2026"), new columns car, step reached,
   cheapest price seen; insurer filled from the cheapest quote. Total,
   policy and commission stay "-" until bought (no data yet). Checked:
   unit (`seenOf`), e2e; picture 03.
4. **Company members.** `broker-company/pages/Members.tsx`,
   `MemberRequests.tsx`, `words.ts`: "Request sent: <name>. Your account
   handler checks it today." in place; members in cover count only
   members in cover, employees plus dependants equal it, and
   "1 joiner waiting" is its own line. Checked: e2e; picture 04.
5. **Group medical (staff).** `broker-group-medical/` words, `Census.tsx`,
   `CompanyPage.tsx`; optional `count` prop on `ui/templates/FilterList.tsx`.
   Figures say "net of VAT" and "if the waiting changes apply"; the list
   heading and its count equal the cards (73 in cover). Checked: e2e;
   picture 05.
6. **Premium book.** `broker-premiums/View.tsx`: zero owed shows "-";
   the column is left out when no invoice owes anything. Checked: e2e
   (no "None" on the page); picture 06.
7. **Client 360 receipt.** `broker-clients/Profile.tsx`, `model.ts`
   (`receiptOf`), words; `broker-portal/docs.ts` keeps the journey's
   own number so the visitor, Client 360 and the client app show the
   same receipt (RCT-F0001; was RC-RCT-F0001 in the app). Checked: unit,
   e2e; picture 07.
8. **Contact source.** `crm/Contacts.tsx`, `words-leads.ts`: "Source:
   Online quote" from the converted lead. Limited to online-quote leads
   because the first version changed the bank's text (golden caught it,
   fixed, rerun green). Checked: e2e; picture 08.
9. **E-card.** `Members.tsx`: the card is shown at the top of the page,
   scrolled into view, with "SAMPLE - fictional". Checked: e2e (in
   viewport); picture 09.
10. **Claim inputs.** `broker-motorclaims.module.css`: text and date
    inputs min 44 px. Checked: e2e at 390; picture 10.
11. **Insurer pick.** `crm/crm-issue.module.css`: select min 44 px.
    Checked: e2e at 390; picture 11. Search boxes left alone (DT1).
12. **Public requests.** `broker-funnel/corporate/` (`submit.ts`
    `formProblems`, `Request.tsx`, words): every missing field listed at
    once; reference reads "Request 001". Checked: unit, e2e; picture 12.

## Checks

| Check | Exit | Result |
|---|---|---|
| `pnpm lines` | 0 | ok |
| `pnpm -r typecheck` | 0 | ok |
| vitest (111 files: broker-*, crm-*, boundaries, arabic, style, rtl, tenant-*, new) | 0 after fix | 1 failure first (crm-removal registry needed the new spec); fixed, rerun 9/9; rest 106 files passed |
| `e2e-shard broker` (E2E_PORT=4482) | 1 | 237 passed, 4 failed: all `broker-campaigns.spec.ts:46` ("Sent here, simulated" is not in the source of `claude/broker-int` either; pre-existing, not touched, not weakened) |
| `e2e-shard golden` (4481) | 0 | 2 passed (first run failed on finding 8, fixed) |
| `e2e-shard security-controls` (4485) | 0 | 84 passed |
| `e2e-shard verify` | 0 | no spec "in no shard" |

Notes: merge of `origin/claude/broker-int` was "already up to date" at
the last checks. After the finding-8 narrowing only golden and lines
were rerun, not the whole broker shard (the change only removes a line
for non-online-quote leads).
