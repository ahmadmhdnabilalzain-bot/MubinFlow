STATUS: DONE

# CD2: claims desk fixer (branch claude/broker-cd2, from broker-int)

Branch merged with `origin/claude/broker-int` at the end: already up to
date (no conflicts). No sub-agents, no pull request, no deploy. The
bank and `apps/web/e2e/golden` were not touched.

## What changed, by item

1. **Intake claim on the desk.** The desk already read the demo store
   (`story.ts` `storyClaims`, `useDesk.ts`); checked in the browser: an
   intake claim becomes MC-0001 and the board goes 28 to 29 open, it is
   "ours to send" and can be dispatched. Added unit tests that pin it
   (row exists, step `send`, timed `register` after a send, a draft is
   not a desk claim). The data set's 43 are unchanged.
2. **Fault colour wording.** `motorclaims/faultLabels.ts`: green "the
   other driver was at fault", red "our client was at fault", white
   "fault shared or not yet known" (the data set's third colour is
   `white`, the label code was not renamed), plus the line "Demo: as
   written on the sample police report" under the legend
   (`broker-motorclaims/intake/ReportCard.tsx`). A grep of
   `apps/web/src/broker-*`, `home/broker`, `packages/demo-data/src/broker*`
   and `src/motorclaims` found no other visible "Placeholder" or "to be
   confirmed by the owner" text (the only other hits are code comments
   and input placeholders).
3. **Follow-up hours.** Root cause: the settings page
   (`Targets.tsx`) called `targetsFor` without the data set's
   `claimSettings`, so it showed the fallback 24/48/72 for every
   insurer while the desk rows used the insurer's own hours (for
   example 48 to register for one insurer). The page now passes
   `book.claimSettings` in both places, so the settings page, the
   target after "send" and the Why text agree. `stepHours` was right.
4. **Send writes the claim's status.** New `bcdSent` in the desk slice,
   written by the dispatch reducer case and removed by undo
   (`state.ts`; helper `sent.ts`). Motor `sent-to-insurer`, medical
   `sent-to-tpa` (BROKER-STATES.md). The motor list and claim history
   (`broker-motorclaims/hooks.ts`, `ClaimList.tsx`) and the medical
   list and detail (`broker-medical-claims/hook.ts`) read it, so
   clm-027 and clm-011 read "Sent to administrator" / "Sent to the
   insurer" on every page (browser-checked). A claim already past the
   send keeps its own status. Note: written in the desk slice, read by
   both claim modules, rather than inside either module's own store,
   to keep the hook minimal beside MC1 and MD1.
5. **Medical dates.** `packages/demo-data/src/broker/claims.ts`: an open
   medical claim whose last step was more than 14 days old has its
   whole path (steps, filed and incident dates, done follow-ups) moved
   so the last step is 5 to 14 days before the demo clock; no random
   draw changed, no premium or commission touched. Overdue targets now
   read as days. "To call" stays 7. The Why text for medical claims
   says the rule ("counted from its last step to the demo clock,
   against the insurer's decision hours").
6. **Timeline names.** `ClaimTimeline.tsx` shows the person's name for
   dispatch, follow-up and call entries, not `emp-001`.
7. **Send follow-up.** On the tab already, the right-hand button now
   scrolls to and focuses the form (`ClaimPage.tsx`, `focusForm`; the
   forms carry `desk-form-<tab>` ids).

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` (e2e-progress removed first) | exit 0, max 80 |
| New `tests/unit/broker-cd2.test.ts` | 11 passed |
| Unit: arabic-audit, module-state, style-rules, rtl-css, broker-c1, claimdesk logic and module, medical claims, motorclaims flow/module/render/source/money/rules, group medical | 16 files, 309 passed, exit 0 |
| Unit: every `broker*` file in apps/web/tests/unit | 40 files, 657 passed, exit 0 |
| Unit: packages/demo-data tests/broker | 10 files, 86 passed, exit 0 |
| Specs broker-claimdesk, broker-motorclaims, broker-motorclaims-bc, broker-medical-claims (own server, port 4495) | 83 passed, 3 skipped, exit 0 |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | 149 passed, 1 skipped, exit 0 |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | 2 passed, exit 0 |

## Left open

- Home (gm) counts 10 past target against the desk's 7 (AW2 item 2):
  not in this brief, not changed.
- The third colour is still labelled `white` in the data, worded as
  "fault shared or not yet known".
