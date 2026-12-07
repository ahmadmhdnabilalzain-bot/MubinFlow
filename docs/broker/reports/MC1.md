STATUS: DONE

# MC1: motor claims fixes (broker edition)

Branch `claude/broker-mc1`, cut from `origin/claude/broker-int` and
merged with it twice (the second time after the first full run; every check
below was re-run on the final merge; conflicts in `state.ts`, `flow.ts`, `ClaimList.tsx`
and `Profile.tsx` fixed by keeping both sides) before the final checks.
Demo clock: Tuesday 27 October 2026, 10:00. Items 1, 8 and 9 of AW2.

## What changed

1. **Garage claims can be closed** (`apps/web/src/broker-motorclaims`).
   After "Ready for collection" the tracker now has a last step "Close
   the claim" (BROKER-STATES garage route: `ready-for-collection` ->
   `closed`), a "Claim closed" row on the timeline and "Closed on <date>
   at <time>." once done. The client gets a WhatsApp line (simulated).
   `flow.ts`: `closeClaim`, `repairFinished`. `state.ts`: `McCase.closed`
   and step `closed`. Seeded closed garage claims open closed, with their
   own day and time from the data set's history. Once the repair is
   finished, "Ask for a recovery truck" and the slots are hidden
   (`GaragePanel.tsx`). The claims list shows "Closed" for such a claim.
2. **The intake lists every claimable policy**, with a search box
   (policy number, client or plate; plate spaces do not matter) and 44 px
   rows (`intake/ClaimIntake.tsx`, new pure `intake/pick.ts`). It shows
   "N of M policies". OFQ-2026-00084M (Faisal Barakat) is found.
3. **Client 360 reads the motor claims store** (`apps/web/src/broker-clients`,
   new pure `motor.ts`, `Profile.tsx`). Claims started on the claim
   screens are listed with their state (started, submitted, garage steps,
   closed; cash route; total loss: valuation, checklist, settled, closed),
   a data-set claim moved there shows its new state, "Open claims" counts
   them, and a settled total loss adds a "Leads from claims" panel: "Insure
   the replacement for <vehicle>", High priority, linking to the claim.
4. **No stamp passes the demo clock.** `McCase.clock` ("HH:MM") is read
   once from the data set (`BROKER_NOW`, exported through
   `packages/demo-data/src/broker-w13a.ts` and `source.ts`, the only file
   that imports the data package). `flow.ts` `stampOf(c)` = the step scale
   capped at the clock; later steps keep the clock's minute and `tick`
   keeps their order. Photo times, message times and the truck time use
   it. `timeAt` is unchanged (existing tests untouched).

## Tests added

- `tests/unit/broker-motorclaims-mc1.test.ts` (16 tests): close rules and
  stamp, seeded closed claim, stamps never pass the clock (20 steps), the
  picker (all rows, search by number, client, plate), Client 360 rows,
  moved states, other client's claim hidden, total-loss lead.
- `e2e/broker-motorclaims-mc1.spec.ts` (desktop and phone; shard file
  `e2e/shards.d/broker-motorclaims-mc1.json`, broker shard): intake list
  and search at 44 px, the full garage walk to "Close the claim", no
  future times, no truck or slots when finished, Client 360 row "Closed".

## Real exit codes

| Check | Exit |
|---|---|
| `pnpm -r typecheck` | 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` | 0 (max 80) |
| Unit: mc1, flow, module, source, render, reimburse, clients, links, client, portal-scope, portal-render, p1-consistency, module-state, arabic-audit, boundaries, module-boundary (16 files, 244 tests; 15 files, 228 tests re-run after the last merge) | 0 |
| Specs broker-motorclaims, -bc, -mc1, broker-clients vs my server (4514), after the merge | 0 on the final merge (45 passed, 1 skipped: the phone run of an existing Hide amounts test) |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` (my server stopped first) | 0 on the final merge (153 passed, 1 skipped) |
| `node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE | 0 on the final merge (2 passed) |
| `node scripts/e2e-shard.mjs verify` | 0 |

`e2e/golden` untouched; no test weakened or deleted; bank untouched.

## Left open

- Message and photo times now repeat "10:00" after the ninth step of a
  claim (capped at the clock) rather than stepping back from it.
- A claim started by a client from the app (route not yet set) shows as
  "Submitted" on Client 360 until the handler routes it.
- Total-loss and cash claims keep their own slices; Client 360 reads them
  only for claims started here or already seeded in those slices.
- AW2 items 2 to 7 and 10 are outside this brief.
