STATUS: DONE

# CD3: one status after a desk send, one past-target figure

Branch `claude/broker-cd3`, cut from `origin/claude/broker-int` and merged
with it again before the final checks (61 commits, no conflicts, every
check below re-run on the merged tree unless marked otherwise). No
sub-agents, no pull request, no deploy. The bank and `apps/web/e2e/golden`
were not touched. Demo clock: Tuesday 27 October 2026, 10:00.

## What changed

### 1. One status everywhere after a desk send

Before: the desk's "send" wrote a separate overlay (`bcdSent`, read only
by the medical list and the motor list), so after a send the medical list
said "Sent to the administrator" while Client 360 and the client app could
still say "Received".

Now one press makes two store actions, in the same click
(`broker-claimdesk/send.ts` `sendPress`, used by `ClaimSend.tsx`):

- **Medical claim:** the desk's dispatch plus MD1's `broker-medical-step`
  to `sent-to-tpa`, stamped with the desk stamp (demo clock). Every reader
  that already reads the step store (medical list and page, desk rows,
  Client 360, client app) agrees. Undo is the same action with `undo: true`
  (`broker-medical-claims/state.ts`): it removes the claim's last step only
  if it is that step, so a later step is never undone by a stale press. The
  audit line says "took back the step".
- **Motor claim:** the claim's own record in the motor store
  (`McCase.sent`, new `broker-motorclaims/sent.ts`; store step
  `sent-to-insurer`, undo step `sent-undone`). Client 360 (MC1's
  `broker-clients/motor.ts`) reads it as `sent-to-insurer`; the motor list
  and claim page read it through `withMotorSent`. A record the send had to
  create (claim not yet touched) is removed again by undo; a record the
  handler already had is kept. Any later step makes the record the
  handler's own, and a stale undo then changes nothing.
- **Client app** (`broker-client/live.ts` `withLiveClaims`, used by
  `useClientView`): claims are read through the medical steps AND the motor
  store (`claimsWithMotor`), so the client sees the staff's state.
- **The old overlay is retired as a source of truth.** `bcdSent`,
  `withSent` and `sentStatusOf` are kept only because the CD2 unit test
  (`broker-cd2.test.ts`, not to be touched) and `kernel.expect.ts` still
  name them; nothing in the app writes or reads them for status. The three
  readers (`broker-motorclaims/hooks.ts`, `ClaimList.tsx`,
  `broker-medical-claims/hook.ts`) now read the stores that own the state.
  `sent.ts` says so at the top.

### 2. AW2 item 2: Home counts the desk's own figure

`deskToCall` (P1) already supplied Home's figure, but Home built the desk
rows on its own: without the medical steps, the claims made in the story
(intake claims, medical claims a client sent) and with a cache that did not
follow them. So the Home tile and the desk's "To call" drifted apart as soon
as anything was done on a claim. Now one function, `deskRowsOf(state, now)`
(`broker-claimdesk/world.ts`), builds the rows for the board, the claim page
(`useDesk`) AND Home (`home/broker/facts.ts`); Home's memo follows the
medical steps, the motor store and the client medical claims. At the demo
clock both read 7 (2 motor, 5 medical). Home built its rows without
the stores, so it could not follow a step taken on a claim; I could not
reproduce the exact "10" of AW2 on this branch (at the opening state both
read 7), so the unit tests pin the agreement after a call, a medical step
and a story claim instead.

## Tests added: `tests/unit/broker-cd3.test.ts` (13 tests)

- For one medical claim (CLM-2026-0027) and one motor claim
  (CLM-2026-0011): after a send the medical/motor list, the desk row,
  Client 360 and the client app all read the same state (and so the same
  staff word and the same client word from `broker-claim-words`); after
  undo they all go back, and no record is left in either store.
- Nothing is written to `bcdSent` by a send.
- Undo keeps a motor record the handler already had; removes one the send
  made; a stale undo after a later step changes nothing (motor and medical);
  a second press does not add a second medical step.
- Home's past-target figure equals the desk's `red` count at the start,
  after a call is logged on a late claim, and after a medical step; the
  motor/medical split is the desk's.
- `claimsWithMotor` leaves unknown claims as the same objects.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` (merged tree) | exit 0 |
| `pnpm lines` (e2e-progress removed first; merged tree) | exit 0, max 80 |
| Unit, merged tree: all `broker-*`, `home-broker-*`, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, boundaries, module-boundary, route-boundary, kernel-registry, tenant-* | 74 files, 1096 passed, 1 skipped, exit 0 (before the merge: 67 files, 1039 passed, 1 skipped) |
| Specs `broker-claimdesk*`, `broker-medical*`, `broker-motorclaims*`, `broker-client*` against my server (port 4523, before the merge) | 154 passed, 4 skipped, 6 failed. All 6 are in `broker-client.spec.ts`: "the broker sends an invite after payment" (button not enabled), "S1: a signed-in client cannot use another client's invite link" (same button) and "the bank has no client seat" (needs the bank company), each at desktop and phone. The same three fail identically on an untouched `origin/claude/broker-int` server (desktop project, port 4524), so this change did not cause them. They are NOT covered by the broker or golden shard either (neither runs `broker-client.spec.ts`), so I could not show them passing: open for the owner of that spec. The other 154 specs, including every `broker-client` test about the client's own pages and every claim desk, medical, motor and clients test, passed. |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` (my server stopped first) | before the merge: 153 passed, 1 skipped, exit 0. After the merge: 153 passed, 1 skipped, exit 0 |
| `node scripts/e2e-shard.mjs golden`, no GOLDEN_WRITE | before the merge: 2 passed, exit 0. After the merge: 2 passed, exit 0; golden files untouched (git status clean) |

## Left open

- `bcdSent` and `withSent` stay as dead, documented code until the CD2 unit
  test that names them can be changed by its owner.
- Home reads the desk at the demo clock when the page opens; the desk's
  clock advances while it is open, so a very long desk session can show a
  claim going red a few minutes before Home does (same clock rule as before).
- AW2 items 1 and 3 to 10 are outside this brief.
