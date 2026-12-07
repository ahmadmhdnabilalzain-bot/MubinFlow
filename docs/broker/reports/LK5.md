STATUS: DONE

# LK5: back-office Clients page and the staff/client name clash

Branch `claude/broker-lk5` from `origin/claude/broker-int` (merged again
before the final checks; it was already up to date). No sub-agents, no
pull request, no deploy.

## What changed

1. **`#/sales/customers` in the broker company** (bank unchanged).
   - Data: the four names came from `apps/web/src/sales/seed.ts`
     (`SEED_CUSTOMERS`). The bank list is now `BANK_CUSTOMERS`; the
     exported names are read through `byWorkforce` (the way the other
     app-side seeds are gated). New `apps/web/src/sales/seed-broker.ts`
     gives the broker the first four company clients of the broker
     book, names and TRNs exactly as Client 360 shows them
     (Harbour, Dunes, Pearl, Sand: all "Demo"). Ids, amounts, dates
     and states are the bank's, so every figure and aged balance is
     unchanged; only invoice and quote line words are the broker's
     (policy servicing fee, risk review day, and so on).
   - Sub-nav: the strip is the area group (`reports` / `finance`,
     "Finance links"). `apps/web/src/nav/broker-places.ts` now places
     the five sales areas (`sales.customers`, `.quotes`, `.invoices`,
     `.receipts`, `.aging`) in the broker's "Back office" group (the
     table the premium and commission pages already use). The strip
     under Clients now reads Premiums, Past due premiums, Line cash
     flow, Commission from insurers, Insurer statements, Producer
     commission, Expected commission, Clients, More. The payroll
     journal, gratuity, cost and budget, forecast, data room,
     accountant workspace and fixed assets items are gone for the
     broker. Seats and roles are unchanged (grants in `nav/seats.ts`).
   - Heading spacing: on this build the "Clients" heading already sits
     clear of the chip row at 1440 and 390 (see the screenshots), so
     no CSS change was needed.
2. **Name clash.** The broker IT manager was "Anand Iyer", the name of
   the client on inv-0088. Now "Anand Pillai" (staff data only,
   `packages/demo-data/src/workforce-broker.ts`). I kept the first
   name because `e2e/broker-commission.spec.ts` signs in as `/Anand/`
   and that spec must not change. New test
   `packages/demo-data/tests/broker-staff-client-names.test.ts`: no
   staff display name equals a client or contact name (it fails with
   the old name), no two staff share a name, every company client says
   "Demo".
3. **Suppliers (controller's later note).** Names carry "Demo" for the
   broker only: Gulf Peak Demo Technology Trading LLC, Al Noor Demo
   Auto Garage LLC, Desert Rose Demo Stationery Trading, Cloudline Demo
   Software FZ-LLC, Tamkeen Demo Training Institute, plus the sample
   files' Harbour Gate Demo Document Services LLC, Blue Dune Demo Office
   Furniture LLC, Oasis Demo Print Works LLC. One table
   (`apps/web/src/payables/names-broker.ts`) is read by the payables
   seed (`seed-broker.ts`, which B4 had started for the garage), the
   asset register seed, the e-invoice sample files
   (`demoFile()`/`demoFileNew()`; the old constants stay for the bank
   and its tests) and the document reader's sample PDFs. TRNs, ids and
   addresses stay, so matching by TRN still works. New test
   `apps/web/tests/unit/broker-demo-names.test.ts`: every supplier,
   asset supplier and ledger client the broker shows carries "Demo";
   the bank keeps its names.

Screenshots (1440x900 and 390x844, deviceScaleFactor 1, read by eye):
`docs/broker/look/lk5/bo-clients-{before,after}-{1440,390}.png`.
Before: payroll sub-nav, four non-broker names with TRNs. After: the
back-office sub-nav and four "Demo" clients; heading clear of the chips
on both sizes; no sideways scroll.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0, max 80 |
| demo-data vitest | exit 0, 95 files, 939 tests |
| web unit: sales, payables, assets, einvoice, docread, purchase, all `broker-*`, boundaries, module-state, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, broker-p1-consistency, shell-nav, feature-switch-nav, leak-routes, wiring-*, kernel-registry | exit 0, 91 files, 1448 tests (kernel-registry 21 pass on the merged line) |
| e2e `payables` (holds `sales.spec`), bank build | exit 0 |
| e2e `crm`, `demo-connectors`, bank build | exit 0 |
| e2e `ledger`, bank build | first run exit 1: `broker-commission` "/Anand/ cannot open the pages" (my first rename dropped the first name). Fixed (Anand Pillai); rerun exit 0, 49 passed, 5 skipped |
| e2e `broker` (`E2E_COMPANY=broker`) | exit 0, 153 passed, 1 skipped (after the fix) |
| e2e `golden` (no GOLDEN_WRITE) | exit 0, 2 passed, on the final code (also passed once before the Anand fix) |

## Before and after

- Clients page, broker: payroll sub-nav and "Al Manara Logistics LLC,
  Sahra Hospitality Group, Bayt Al Hikma Schools, Qamar Retail
  Trading" -> back-office sub-nav and the four Demo clients.
- Bank: unchanged (the golden shard proves it; the bank sales seed,
  supplier, asset and e-invoice names are the same constants).
- IT manager: Anand Iyer -> Anand Pillai.

## Left open

- The Arabic names of the other suppliers stay as shipped (Arabic is
  parked); only the garage has B4's Arabic with "Demo" in spirit.
- The page's own words "Who the company sells to" and "open
  invoice(s)" are the shared sales words, not changed here.
- The "Clients" tab in the Back office strip shares its word with the
  Clients group; its label can be made more specific if wanted.
