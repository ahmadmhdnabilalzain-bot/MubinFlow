STATUS: DONE

# CS1: one consent store, and what a withdrawal stops

Branch `claude/broker-cs1`, from `claude/broker-int` (merged again before
the final checks: already up to date). No pull request, no deploy.

## What changed

### 1. One consent store (AW8 finding 1)
- `apps/web/src/broker-compliance/store.ts` (new): `consentNotes`,
  `consentSnapshot`, `snapshotOf`, `statusOf`. The data set's answers are
  the seed; the answers recorded in the session are laid over them.
- Three readers, one function:
  - consent grid: `ConsentTab` reads `snapshotOf`;
  - Client 360: `consentsOf(book, id, added)` in
    `broker-clients/model.ts` reads `snapshotOf`; `Profile.tsx` passes
    `state.brokerConsentAdded`;
  - messages page: `ClientMessages` reads `snapshotOf`; the older
    `recordingConsentOf` now delegates to it.
  - `allNotes` (activity tab) now calls `consentNotes` too.
- Before: grid and audit line moved, Client 360 and messages kept
  "Given. Recorded on 8 October 2020". After: all three show the new
  answer (e2e checks messages and Client 360 after a withdrawal).

### 2. A withdrawal has effect (AW8 finding 2)
- `broker-comms/rules.ts` (new, pure): `sendVerdict`, `channelBlock`,
  `recordingState`.
- Marketing withdrawn: a message marked "Marketing or a promotion" is
  blocked on every channel with a plain reason ("Not sent. The client
  withdrew marketing consent on 9 October 2020. ..."); the send button is
  disabled. Service messages (the three templates, or "Write your own"
  marked "A service message") still go. "Write your own" defaults to
  marketing, the safer choice.
- Call recording withdrawn or never asked: a logged call is not tagged
  "Recorded"; the new "Record this call" box is disabled with the reason
  beside it.
- A channel's consent withdrawn: the consent page now takes three more
  kinds ("WhatsApp messages", "SMS messages", "email messages"), kept in
  the same store. A closed channel is disabled in the channel list
  ("WhatsApp (consent withdrawn)") and is never the one in use. The
  data set holds none of these, so nothing is closed until it is
  recorded. The consent grid columns are unchanged (three purposes).
- Existing "Demo" labels kept.

### 3. Demo clock and wording (AW8 finding 20)
- Messages are stamped `BROKER_NOW` (10:00), not 09:00. Consent answers
  start from `BROKER_NOW` and move on one minute per answer
  (`answerTime`; a bare date keeps the old 09:01 start, so its existing
  test is untouched).
- "Sent here, simulated" is now "Demo: nothing was sent"; the send
  and call toasts end "Demo: nothing was sent." No `Date.now` added.

## Tests
- New `tests/unit/broker-consent-store.test.ts` (12 tests): the three
  readers agree after a change (seed and overlay, other client
  untouched, later answer wins); the demo clock; blocking rules per
  consent kind (marketing on every channel, service still goes, channel
  closed and reopened, recording on/withdrawn/none).
- New `e2e/broker-consent-store.spec.ts` (desktop and phone).
- `e2e/broker-comms.spec.ts`: one assertion text changed from
  "Sent here, simulated" to "Demo: nothing was sent" (the wording the
  brief asked for). No test weakened, skipped or deleted. No state key
  added, so no `kernel.expect.ts` change. `apps/web/e2e/golden` untouched.

## Checks (real exit codes)
| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 (max 80) |
| Unit: all `broker-*`, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, boundaries, kernel-registry, tenant-* | exit 0: 62 files, 958 passed, 1 skipped |
| Specs `broker-compliance*`, `broker-comms*`, `broker-client*`, new consent spec, against my server (port 4532) | exit 1: 83 passed, 6 failed, all in `broker-client.spec.ts` (invite button disabled; "bank has no client seat"; invite link). Not consent paths. The same spec passed inside the broker shard below, so I treat the 6 as an artefact of running it outside the shard's own set-up (not proven on the base branch) |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | exit 0: 153 passed, 1 skipped |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | exit 0: 2 passed, bank text unchanged |

## Look
`docs/broker/look/cs1/`: `consent-{1440,390}.png` (consent tab with the
record form after a withdrawal) and `messages-blocked-{1440,390}.png`
(a promotion blocked with its reason). Viewed at both sizes: no sideways
scroll, the reason reads under the message, the disabled button is clear.

## Open
- The "Record this call" row is 44 px high (`.check`); after that last
  CSS/markup change I re-ran style-rules, rtl-css, broker-comms unit
  tests, typecheck, `pnpm lines` and the consent and compliance specs
  (12 passed), not the full shards again.
- RN1, LK1 and LK4 touch the same screens; no conflicts arose (nothing
  new on `claude/broker-int` when I merged).

## After the second merge
`claude/broker-int` had moved by the final push; it merged without
conflicts. After that merge: `pnpm -r typecheck` exit 0, `pnpm lines`
ok, and the consent, comms, compliance, clients, kernel-registry and
boundaries unit tests pass (95). The shards were not re-run after this
last merge.
