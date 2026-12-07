STATUS: DONE

# GM1: group medical endorsements reach accounts

Branch `claude/broker-gm1`, from `origin/claude/broker-int`.

## What was wrong
"Raise the charge" (and "Record the credit" for a leaver) only moved
the endorsement's state. No invoice, journal or Premiums due change.

## What it does now
- Premium book store (`broker-premiums/state.ts`): new `endorsed`
  list and action `bkprem-endorsement-invoice` (one per endorsement,
  repeats ignored, zero total refused).
- `world.ts` `withEndorsed`: adds the invoice to the book that every
  reader goes through (`booksOf`, `withReceipts`), so Premiums due,
  #/bkprem/premiums, past-due, cash, Client 360 and the client app
  all move. Charge = `INV-2026-` + next number, net = pro-rata,
  VAT = 5% (from the endorsement's engine figures), due in 30 days.
  Leaver = `CN-2026-` credit note (negative), state credited, never
  collected.
- Journals: the existing `postings.ts` posts them, no change: charge
  Dr 1310 / Cr 2010 + Cr 2310; credit with sides swapped
  (`broker:prem:issue|endorse-credit:inv-own-NNN`).
- Group medical (`broker-group-medical`): `invoice.ts` builds the
  step; the Endorsements tab dispatches it with the advance, shows an
  Invoice column linking to `#/bkprem/invoice/<id>`, and toasts.
  Undo is refused once invoiced, credited or applied (the trail
  stays). "Changes this month" already counted session endorsements;
  a unit test pins it.
- Audit: `pay.broker-endorsement-invoiced` (no amounts, no names).
- Money stays integer fils through the engine. Bank untouched; words
  in `words.ts`.

## Tests added
- `tests/unit/broker-gm1.test.ts` (11): pro-rata exact, invoice and
  credit created, numbering, Premiums due moves by the total, credit
  not collected, journals balanced, once only, monthly count, undo
  lock.
- `e2e/broker-group-medical.spec.ts`: "Raise the charge makes a
  premium invoice in the book" (desktop and phone).

## Checks (real exit codes)
- `pnpm -r typecheck`: 0 (also after the final merge)
- `pnpm lines`: 0
- Unit (gm1, group-medical x2, premiums, p1-consistency, c1, clients,
  client, insights, home-broker x2, module-state, arabic-audit,
  audit-coverage, boundaries, isolation): all pass. After the final
  merge: gm1, group-medical, premiums, module-state, arabic-audit
  pass (81 tests).
- broker-group-medical.spec.ts + broker-premiums.spec.ts on my
  server: 32 passed.
- Broker shard: 139 passed, 1 skipped, exit 0 (before the last merge).
- Golden shard (no GOLDEN_WRITE): see the controller note below.

## Open
- `kernel-registry.test.ts` failed on `brokerPortalClaims` before my
  change (same failure on a clean broker-int); not mine, not touched.
- The controller merged GM1 into broker-int together with PR1.
