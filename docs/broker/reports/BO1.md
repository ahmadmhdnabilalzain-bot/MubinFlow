STATUS: DONE

# BO1: broker back office fixes

Branch `claude/broker-bo1`, from `origin/claude/broker-int` (merged again
at 13c0bd8c1 before the final checks).

## What changed

1. Commission is in the ledger. One chart: the ledger's own. No BK codes.
   - `broker-commission/postings.ts` (new): per insurer statement,
     "earned" (Dr 1310, Cr 4010 net, Cr 2310 VAT), "shares" (Dr 6420,
     Cr 2020) and, after the received mark, "received" (Dr 1010, Cr 1310,
     commission plus its 5% VAT). Hook registered in `module.ts`, returns
     nothing unless the tenant is a broker.
   - `broker-commission/chart.ts`: same codes for the VAT page; the
     month journal now also lists the fee invoice, so VAT lines add up
     to the headline (620.22).
   - Ledger: six broker sources (`ledger/derive.ts`, `words.ts`, series
     BI, BN, BR, CM, CS, CR). Premium invoice, credit note, premium
     received, commission earned, producer share, commission received.
     No more "Supplier bill or payment". Credit notes show negative on
     the journals list (`bits.tsx listTotal`). Broker journals list first
     and the "What the broker posts" block replaces the payroll matrix
     rows for a broker. No chart account was added (6710/2610 are
     insurer-only, so producer cost uses 6420 and 2020).
2. Received step: `broker-com-receive` / `unreceive`, only after
   sign-off, once; sign-off cannot be taken back while received;
   audited; journal posts and is removed on undo. Button "Mark commission
   as received" (gm, finance officer, accountant).
3. Words: "1 line needs a step"; "Rules as we read them." dropped for
   broker companies only (`PageFoot`, new key `tpl.sourcesDemo`, bank
   unchanged); an overpayment offers "Refund or carry forward the
   overpayment" instead of asking the insurer to pay; statement list
   shows 14 lines like the detail; splits page shows how shares tie
   (received, held for a policy not in the book, producers, agency);
   the 100.00 fee is fee invoice INV-2026-00126 (7 October 2026), now
   linked from the VAT page.
4. Rail: for a broker back office seat, "Reports" opens premiums cash
   flow (then commission, then VAT) (`nav/registry.ts firstRoute`).
   Areas stay where they were, so `broker-nav` tests are unchanged.

## Tests added
`tests/unit/broker-bo1.test.ts` (19): journals balance and use ledger
chart codes, labels, negative credit notes, received step and undo,
audit lines, no bank leak, overpayment steps, share tie, fee invoice.

## Checks (real exit codes)
- `pnpm -r typecheck`: 0
- `pnpm lines`: 0
- Unit (20 files: touched folders, module-state, arabic-audit,
  kernel-registry, boundaries, nav): 281 pass, 1 fail, pre-existing:
  `kernel-registry` "start state" lists `brokerPortalClaims` (another
  module's kernel.expect, fails on broker-int without my changes).
- `broker-premiums.spec.ts`: pass. `broker-commission.spec.ts`: all
  pass except "reads every page" (desktop, phone), pre-existing: it
  expects AED 12,332.68 but the data gives 12,315.18 (AW3 step 34). Not
  edited, per rule.
- `node scripts/e2e-shard.mjs ledger` (bank build): exit 1, 47 passed,
  2 failed = the same stale-figure spec above; nothing else.
- `E2E_COMPANY=broker ... broker` shard: passed (139, 1 skipped).
- `golden` shard, no GOLDEN_WRITE: passed (2).

## Open
- Fix the stale 12,332.68 in broker-commission.spec.ts and DEMO-SCRIPT
  (owner of the spec) and `brokerPortalClaims` in kernel.expect.
- Reports rail highlights the Insurance word while on the cash page.
- Cash received posts commission plus VAT; a short payment stays on 1310.
