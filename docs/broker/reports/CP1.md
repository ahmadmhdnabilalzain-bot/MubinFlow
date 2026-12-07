STATUS: DONE

# CP1: client payments fixer (broker edition)

Branch `claude/broker-cp1`, from `origin/claude/broker-int` (merge of
the latest int was "already up to date" at the final check).

## Before and after, per item (re-checked on the current build)

| # | AW6 item | Before (current build) | After |
|---|---|---|---|
| 1 | Instalments paid on the click; rows 1 and 3 Paid, past due 17,374 | Still true that the click posted AED 8,687.00 at once. The Paid + Owed arithmetic itself was already fixed by PR1 (rows now 1 Paid, 2 and 3 unpaid). The invoice still said "Past due" after instalment 1 although the books treat only a missed instalment as late. | Choosing Instalments only shows the plan (3 rows, amounts, due dates, "Not paid yet"; nothing recorded). "Pay instalment N" is its own step with a review and Confirm. Paying the rest by card or wallet after a plan pays each unpaid instalment, so rows, paid total and owed always agree. The client invoice's due date and past-due flag now follow the plan like the staff books: after instalment 1 it reads "Due in 30 days", AED 17,374.00 owed, 8,687.00 paid; staff `#/bkprem/invoice/inv-0090` reads Total 26,061.00, Paid 8,687.00, Owed 17,374.00. |
| 2 | Card and Wallet settle in one tap | Still one tap. | Review step (invoice number, amount, "Paid by", "Demo: nothing is charged."), then Confirm payment, then "Thank you. Your payment is recorded in this demo." Back records nothing. |
| 3 | No receipt on paid rows | None. | "Receipt RC-..." and a Receipt button per paid row (sample PDF, "SAMPLE - fictional", "Demo: nothing was charged"). Number is the books' receipt (`RC-L-0001` for a payment made in the demo); a dataset payment shows its own number (`RC-0092`). No commission in the file. |
| 4 | Motor claim copy | "Demo: the claims link, the police report reader and the messages are simulated with sample data." | "Demo: the claim, the police report reader and the messages are simulated with sample data." |
| 5 | Sign-in "Clients" lists the board | **Already fixed** on the current build: "The board" is its own group after "Clients" (Clients holds only Faisal Barakat). No change made. |
| 6 | Medical bill button for motor-only | Button shown to cli-099. | Hidden unless the client has a live medical policy (`claimOptions`). cli-099: Motor accident only; cli-016 and cli-053: both. |
| 7 | Role word "client" on own profile | "Nadia Aziz client . Sharjah" | The role word is dropped when the person has no relation: "Sharjah . +971 ...". Household members keep their relation (head, spouse, child). |

cli-053, cli-099 and cli-016 were each walked on the current build.

## Files

- `apps/web/src/broker-portal/pay.ts`: `planRows` and `nextRow` (pure
  plan preview), plan cut once from the balance (`base`), settle-the-rest
  pays each unpaid instalment.
- `apps/web/src/broker-portal/pages/PortalPayments.tsx`: Choice (plan
  and review steps), receipts.
- `apps/web/src/broker-portal/scope.ts`: due date and past-due follow
  the plan.
- `apps/web/src/broker-portal/docs.ts`: `receiptNo`, `receiptDoc`.
- `apps/web/src/broker-portal/pages/PortalClaims.tsx`: `claimOptions`.
- `apps/web/src/broker-client/ClientPages.tsx`: profile role word.
- `apps/web/src/broker-motorclaims/words.ts`: claim copy.
- `words.ts` and `words-ar.ts` of broker-portal: new keys, English and Arabic.
- Tests: `apps/web/tests/unit/broker-cp1.test.tsx` (new, 11 tests).

## Existing tests changed (the flow they assert was changed on purpose)

Card now needs a confirm, so three assertions gained the confirm click
and one gained a check that nothing is recorded before it. No test was
weakened, skipped or deleted; no golden file touched.

- `tests/unit/broker-portal-render.test.tsx`: "payments: paying by link".
- `e2e/broker-portal.spec.ts`: the audit-trail test and the "client
  starts a motor claim and pays" test; plus one new e2e test for the
  plan-first instalment flow.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 (max 80) |
| Unit: arabic-audit, arabic-surfaces, arabic-parity, boundaries, crm-removal, kernel-registry, module-state, rtl-css, style-rules, broker-p1-consistency, broker-c1, broker-client*, broker-portal*, broker-premiums*, broker-motorclaims*, crm-broker-client-accept, broker-cp1 | exit 0, 26 files, 400 tests |
| e2e broker-portal*.spec.ts on my server | 28 passed (desktop and phone) |
| e2e broker-premiums*.spec.ts, broker-clients.spec.ts | passed |
| e2e broker-client.spec.ts on my server | 3 tests fail on the broker-server run: "sends an invite after payment" (cli-016 invite button disabled), "bank has no client seat" (needs the bank company) and "S1 invite link". I re-ran them on an untouched `origin/claude/broker-int` build: the same 3 fail there, so they are not from CP1. The same file passes inside the broker shard (below). |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | exit 0, 153 passed, 1 skipped |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | see the last line of this report |

## Screenshots

`docs/broker/look/cp1/`: `d-*` at 1440x900 and `m-*` at 390x844, each:
1 plan (nothing paid), 2 review, 3 after instalment 1 with receipt.
Viewed myself; one overlap (Receipt button on the text at 390) was found
and fixed before the final set.

## Open

- Household heads still read "head" beside their own name in the
  profile list (a relation, kept on purpose).
- Staff invoice page still shows its original due date (8 June 2026)
  while its Owed and Paid figures agree with the client page.
