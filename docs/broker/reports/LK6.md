STATUS: DONE

# LK6: client app fixes (broker edition)

Branch `claude/broker-lk6`, from `origin/claude/broker-int` (merged again
before the final checks; one conflict in `broker-portal/mount.tsx`, kept
both sides: CQ1's `useQuotes` and this branch's story-claims scope). No
sub-agents, no pull request, no deploy. Bank and `e2e/golden` untouched.

## Items, before and after

| # | Before | After |
|---|---|---|
| 1 | #/client/cover "Terms and conditions": four headings collapsed, no text | Four headings always open, each with lines worked out from the policy's own terms in the book (`termsText` in `broker-portal/cover.ts`). Motor: repair type, replacement car, roadside help, excess (drawn with Money, so Hide amounts masks it) and when it applies, total-loss age deduction bands, cash settlement and insurer agreement, optional add-ons. Medical: annual limit, network tier, waiting periods, co-pay, deductible, claim steps, "Some treatment needs the insurer's agreement first. Ask your account handler which." and "The full list of exclusions: Ask your account handler." (the data holds no per-plan pre-authorisation or exclusion fields). A missing terms row reads "Ask your account handler." Line "Demo: sample terms, fictional; the policy wording from the insurer is what counts." shown, plus the shorter SAMPLE note the existing render test needs. |
| 2 | "SAMPLE - fictional" stamp ran across the plate number | Stamp is a small dashed tag in the top corner of the card, which has extra top padding; no card text covered at 1440 or 390 (looked at both). |
| 3 | At 390 the nav scrolled sideways, "Payments" cut | All seven links visible, wrapping to two rows at 390 (tighter gap and padding on phones, each link still 44 px tall); no page-level sideways scroll (scrollWidth equals width on all four pages at both sizes). |
| 4 | ISO date on client pages | The four client pages and Documents, Messages, Profile show no ISO date. The one left was the "accident date" on the sample police report in the client's motor claim form ("2026-10-27"); it now reads in words with the app's `formatDate`. Staff view of that report keeps the raw date (staff e2e/units untouched). |
| 5 | Home "Open claims 1" after starting a claim; new row "Claimed AED 0.00" | Home reads the same story-claims scope as Claims (shared `useStoryScope` in `mount.tsx`): 1 becomes 2 after submitting. A claim with no amount shows "Amount not known yet" (English and Arabic words added). |

## Files

`broker-portal/cover.ts`, `pages/MyCover.tsx`, `pages/PortalClaims.tsx`,
`mount.tsx`, `portal.module.css`, `source.ts` (type export),
`words.ts`, `words-ar.ts`; `broker-client/client.module.css`;
`broker-motorclaims/intake/ReportCard.tsx`; new unit test
`tests/unit/broker-portal-terms.test.ts` (motor, motor with no terms
row, medical, no promise wording, a started claim counted as open with
no amount). Look shots: `docs/broker/look/lk6/client-{1440,390}-{home,
cover,claims,payments}.png` (first screen, scale 1).

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 (max 80) |
| Unit: broker-portal-terms, -scope, -render; broker-client, -isolation; client-wording; module-state; arabic-audit, -surfaces, -parity; style-rules; rtl-css; crm-removal | 13 files, 220 tests passed |
| Unit: broker-motorclaims (flow, mc1, module, render, source), broker-quotes | 8 files, 92 tests passed |
| `broker-client*.spec.ts` and `broker-portal.spec.ts` against my server (port 4516, broker company) | 85 passed, 1 skipped, 6 failed (3 specs, desktop and phone): `the broker sends an invite after payment` (send-invite button not enabled), `the bank has no client seat` (needs the bank server, not the broker one) and `S1: a signed-in client cannot use another client's invite link`. The same three fail the same way on a clean `origin/claude/broker-int` build (checked, desktop), so they are not from these edits. These specs are in no shard. |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | passed: 153 passed, 1 skipped |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | passed: 2 passed (golden files byte-identical, no GOLDEN_WRITE) |

## Open

- Existing tests still use `termsOf` and `TERMS_SAMPLE_NOTE` in
  `cover.ts`; they stay (the old generic text is no longer shown).
- I did not touch the staff page of the sample police report.
- Demo script "Do not click" items 8 and 11 can now be removed.
