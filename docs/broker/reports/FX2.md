STATUS: DONE

# FX2: public quote journeys (AW11, AW12, AW13 #14)

Branch `claude/broker-fx2`, from `claude/broker-int` (82954173c; merged again
before the last checks, nothing new). Pictures: `docs/broker/look/fx2/`
(1440 and 390 wide, each fixed page).

## Per finding

| Finding | What changed | How checked |
|---|---|---|
| AW11 #1, AW12 #8 (data leak) | "Sample documents to try" is now a panel on the page (`SamplePanel`): each sample to use at once or download, Demo line on it. The link to the staff sample page is gone (`SamplesLink` deleted). | e2e: every `href` on motor steps 1 to 5, health, fleet, group medical is the start screen, a quote link, an invite, a made file or the app's Reload link; none names `broker-docread`. Unit: source scan of all public journey files. |
| AW11 #23 | Car step has an Emirates ID upload; samples "Sample: expired Emirates ID", "Sample: registration card with a different chassis", "Sample: test certificate with a different chassis". Notes show, Continue still works. A card read replaces a value that no longer fits the new car. | e2e (2 tests), unit (notes by sample). |
| AW11 #22 | Journey bar shows the broker's name and "Back to start" (broker only; the bank's bar is unchanged). Duplicate bar on company forms removed. | e2e. |
| AW11 #26 | Policy `OFQ-2026-90001M` style (insurer code, year, 5 digits, M; invoice `INV-2026-90001M`, receipt `RCT-2026-90001`, certificate `CERT-2026-90001`). PDFs labelled "Certificate" / "Receipt", plain dates. Done page shows insurer and cover period. Invite id removed from the address on the set-up page; step titled "Check your phone". | unit, e2e (done page, set-up page, address has no `inv_`). |
| AW11 #25 | "rounded half up to the fils" (motor and medical builders). Agency repair says "as you asked" or "this insurer includes them in the price". | e2e. |
| AW11 #27 | Checkbox control is 44 px (24 px box drawn inside) on motor and health steps. | e2e at 390: every checkbox >= 44 x 44 on steps 2, 3, 4. |
| AW12 #16 | Census notes one per member, by name; 30 February rejected and never a member; counts agree. | unit, e2e. |
| AW12 #18 | Reader card says what it read in one line; trade licence prefills the company (not over a typed name). | e2e. |
| AW12 #19 | No chassis note when the list has no chassis column. | unit, e2e. |
| AW12 #21 | One styled upload control (raw file boxes hidden); dates typed day/month/year (`DayInput`, also health, company app forms). 30/02 gets a plain hint. | e2e, unit. |
| AW13 #14 (from the controller) | Two SAMPLE chassis numbers had 18 characters; fixed. | unit: every sample car and paper passes the form's checks; e2e: second purchase in one visit. |

## Assertions I changed (wording or number style only)

- `tests/unit/broker-docread.test.ts`: "2 members have no date of birth" is now one note per member.
- `tests/unit/broker-funnel-staff.test.ts`: `PN-MOT-2026-F0001` to `OFQ-2026-90001M`, `INV-MOT-2026-F0001` to `INV-2026-90001M`; the numbering test now asserts the new style.
- `e2e/broker-funnel.spec.ts`: same two numbers. `e2e/broker-fx1.spec.ts`: `RCT-F0001` to `RCT-2026-90001`.
- `e2e/broker-co1.spec.ts`, `e2e/broker-fx1.spec.ts`: button "Use a sample trade licence" is now "Use this sample: Sample: trade licence".

## Checks

| Check | Exit |
|---|---|
| `pnpm lines` | 0 |
| `pnpm -r typecheck` | 0 |
| vitest (listed set + `broker-fx2`, quotebuilder) | 0: 94 files, 1402 tests (+2 after the AW13 test, run alone: 22 passed) |
| `E2E_COMPANY=broker E2E_PORT=4482 ... broker` | 1: 329 passed, 6 failed, 1 skipped. The 6 are `broker-fx1.spec.ts` lines 64, 96, 197 (desktop and phone); the same 3 fail on a clean build of `claude/broker-int`. Not caused by FX2. |
| `E2E_PORT=4481 ... golden` | 0: 2 passed, golden files byte-identical (never written) |
| `node scripts/e2e-shard.mjs verify` | `broker-fx2` is in shard `broker`; none named "in no shard" |

Notes: the first broker run hit the shard's 15 minute limit (16 not run); the
rerun used `--timeout=50`. The signed-in company app's Fleet and leaver date
fields also take day/month/year now.
