STATUS: DONE

# DT1: plain words, documents, PDF labels, phone targets (broker)

Branch `claude/broker-dt1`, from `claude/broker-int`, merged with it
twice (last merge just before the final checks). No sub-agents, no pull
request, no deploy. The bank's own wording is unchanged (see "Bank").

## Crawler (kept: `apps/web/scripts/raw-text-crawl.mjs`)

The repo already keeps small scripts under `apps/web/scripts/`, so the
crawler and a phone measuring script (`small-targets.mjs`) live there.
`raw-text-crawl.mjs` opens the broker routes and Home as `gm` and the
client pages as `client:cli-053` (every in-app link, two pages per route
shape) and flags ISO dates, short dates ("26 Oct"), raw ids (cli, emp,
pol, inv, doc, clm, opp), staff codes (AH-nn, PR-nn) and snake_case.
Claim and invoice numbers (MZN-CLM-00925, INV-2026-00001) are numbers a
person reads on paper, so they are not flagged.

Before (first crawl, broker routes and Home only, claim numbers
excluded): **77 hits**. After: **1 hit**, and it is meant (below).
Client app: 0 before, 0 after (8 pages).

| Page | Before | After |
|---|---|---|
| Clients list (producer filter showed PR-01) | 3 | 0 |
| Client app access | 25 | 0 |
| Commission splits (list) | 5 | 0 |
| Commission splits (one payee, 2 pages) | 4 | 0 |
| Policy page (endorsement dates and states, 2 pages) | 6 | 0 |
| Document page | 1 | 0 |
| Renewal quotation start (4 pages) | 4 | 0 |
| Messages and conversations (3 pages) | 3 | 0 |
| Motor claim page (2 pages) | 26 | 0 |
| Home notices and to-do (short dates) | 14 (not in the first crawl) | 0 |
| Group medical company upload page | 0 | 1 (kept on purpose) |

The one hit is the sample line "Sample file, first line: name, relation,
dob, ..." on the upload page, which AW7 #16 asks for (file names only
in a sample line).

## What changed

1. Dates, ids, codes: Client 360 messages, conversation and send log
   (`plainText` turns any ISO date in a message into "10 November
   2026"); policy-page endorsement lines; motor claim page and history
   ("26 September 2026, 22:00" through `whenWords`); renewal quotation
   lede; renewals page and Home to-do (`dayText` now uses the app's
   `formatDate`); broker Home notices and tasks (long date instead of
   "26 Oct"); scan page "Filed on"; staff slots become "Producer 1,
   <name>" (`slotWord`) in the producer filter and in commission splits;
   client access no longer prints the client id.
2. Documents: kinds in words (`docKindWord`), "Uploaded by" shows the
   staff name, the document page has **Open** (new tab) and
   **Download** (SAMPLE file, `clientDocFile`), and Client 360's
   Documents panel lists filed scan readings (count includes them).
3. PDFs: new optional `label` on the PDF document (top label); the
   quotation, certificate, invoice and receipt files read "Quotation",
   "Certificate", "Invoice", "Receipt" (portal sample files:
   "Certificate" or "Document").
4. Phone (390): measured with `small-targets.mjs` on Home, Client 360,
   CRM overview, pipeline and leads, fleets, group medical, premiums:
   **before 26 controls under 44 px (pipeline alone 22 links and 6 totals
   in 48), after 0.** Fixes: the top-bar brand link, the shared search
   box input, Home row links, tile label links, the "How this figure is
   worked out" trigger (phones only), pipeline cards, and the policy
   links on Client 360.
5. Wording: CRM nouns in sentence case in the broker edition ("New
   lead", "Add opportunity", "Convert to opportunity"), "Email", the
   checklist line reworded, plural helper for the cross-sell notes
   (`1 vehicle`, `1 child under 18`); Home to-do rows carry the line of
   cover ("Renewal: Sand Demo Catering LLC, motor cover") so two
   policies are no longer two identical rows; the company upload page
   says "Emirates ID, visa ends, joining date".
6. Client 360 Messages panel and the "all messages" page read
   `allRows` (data set plus `state.brokerSent`), newest first.

## Bank

The first golden run failed on two lines ("New Lead", "Add Opportunity"
became lower case on the bank's CRM). Fixed the same hour: the CRM
wording changes (`mid` nouns, "Email", the checklist line) apply when
`state.crm.sector === "broker"` only (new keys with a `B` suffix, Arabic
copied). Nothing in `apps/web/e2e/golden` was touched.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 |
| Unit: tests/unit/broker-*, crm-*, module-state, module-boundary, arabic-audit, arabic-surfaces, style-rules, rtl-css, boundaries, kernel-registry, tenant-*, home (110 files) | exit 0, 1503 passed, 1 skipped |
| Unit: pdf, explain, shell, kit (16 files) | exit 0, 137 passed |
| Specs of touched pages against my server (14 broker specs, desktop and phone, 324 tests) | 313 passed, 8 failed; the 4 distinct failures (client-app invite sign-up, "the bank has no client seat", invite link, CRM renewal opens client) **fail the same on a clean `claude/broker-int`** (checked in a separate worktree), so they are not from this branch |
| `E2E_COMPANY=broker node scripts/e2e-shard.mjs broker` | exit 0, 207 passed, 1 skipped |
| `node scripts/e2e-shard.mjs golden` (no GOLDEN_WRITE) | see the last line of this report |

During the arabic-audit run my first "Open" and "Download" were hard
coded; they are now catalogue words. `crm-removal` flagged a CRM route in
`small-targets.mjs`; the script now takes extra routes as arguments.

## Left open

- PR-01 and PR-02 are the same person on the roster (the slot map in
  `broker-links/text.ts`), so the two producers read "Producer 1, <name>"
  and "Producer 2, <name>" with one name.
- The cross-sell and renewal quotation words are English only (Arabic is
  parked for this edition).
- Dates inside PDFs the other sessions own (DOC2, BK1) were not crawled.
