STATUS: DONE

# DOC2: broker document reader (upload, read, notes that never block)

Branch `claude/broker-doc2`, built on `claude/broker-int` (merged again
before the final checks). Bank code untouched: `apps/web/src/docread`,
`apps/web/e2e/golden` and Zarqan are as they were.

## What I built

New folder `apps/web/src/broker-docread/` (a module, broker sector only).

| File | What it does |
|---|---|
| `kinds.ts` | One table of the nine papers and their fields: Emirates ID, driving licence, vehicle registration card, test certificate, trade licence, passport and visa, salary certificate, census sheet, vehicle list. |
| `read.ts` | `readBrokerDocument(kind, file, ctx?)` returns `{ fields, notes, confidence }` (plus `missing`, `ok`, `basis`, `rows`). PDFs by their text (docread's `readPdf`), SAMPLE pictures by the words inside the PNG, CSV and XLSX by rows. Anything else: asks the person to type it. |
| `checks.ts` | Every check, pure, with the demo clock passed in. |
| `intake.ts` | Several files or a zip bundle; each paper in a bundle is read as the paper its heading says; papers read earlier are compared with later ones. |
| `DocumentUpload.tsx` | THE component: `<DocumentUpload kind=... onRead=... />`. Drag and drop, file picker, phone camera (`capture`), preview, editable fields, notes. |
| `FileDocuments.tsx` | Upload to one client's file: paper picker, panel, "Save to the file", saved list. Raises a task for the handler when a note says "Worth checking". |
| `RecordNotes.tsx` | The notes on a client's saved papers, for staff records. |
| `samples.ts`, `card-image.ts`, `zip-write.ts`, `png-mark.ts`, `SamplesPage.tsx` | The SAMPLE pack (see below). |
| `module.ts`, `state.ts`, `audit.ts`, `areas.ts`, `kernel.expect.ts` | Slice `brokerDocReads`, action `broker-docread-save`, audit line (no name or number), area "Sample documents" under Clients. |
| `source.ts` | The one demo-data adapter (allowed list in `boundaries.test.ts`, one line). |

Bank's docread is reused, not changed: `readPdf` (pdf-read), `readZip`,
`DEMO_STATEMENT` wording. Every reading shows "Demo reader: the live
product uses a document-AI service."

### Checks (never block; each has a sentence, a severity and who acts)

Severity is "Note" or "Worth checking". "Worth checking" also raises a
task for the account handler when the reading is saved.

- Expired: "This Emirates ID expired on 3 March 2026. Ask for a current
  one." (worth checking). Expiring in 30 days or less: "expires in 20
  days." / "expires today." (note). Emirates ID, licence, registration,
  trade licence, passport and visa.
- Name differs from the form, or from another paper read for the same
  person (worth checking).
- Chassis differs between registration card, test certificate and the
  form (worth checking).
- Registration expires before the policy would start (worth checking).
- Licence held under a year: "new driver: insurers may add a loading"
  (note). Driver under 25 (note).
- Trade licence expires within the policy year (note).
- Census: missing dates of birth, duplicate members (worth checking).
  Vehicle list: duplicate plate (worth checking), no chassis (note).
- A paper that looks like another kind: "This looks like a test
  certificate, not an Emirates ID" (note).

### SAMPLE pack

`#/broker-docread/samples` (Clients group, quoting seats) and the link
"Sample documents to try" in every upload panel. Generated in the
browser from fictional data, each marked "SAMPLE - fictional": a PDF and
a picture (PNG) for each of 12 papers, a CSV and an XLSX for the census
and the vehicle list, plus "Download all (zip)". Deliberate cases:
EXPIRED Emirates ID (3 March 2026), Emirates ID ending in 20 days,
licence issued 6 months ago (and a 23 year old driver), registration card
whose chassis differs from its test certificate, trade licence ending
within the year, a census with one missing date of birth, a vehicle list
with one chassis missing. The PNG carries its words in a private chunk
(`mfSm`), so the demo reader reads the picture by its bytes, never by
its name; a real photo is not read and the screen says so.

### Where it is used now

- Client app Documents page (`broker-portal/pages/PortalDocuments.tsx`):
  "Add a paper to your file" at the top.
- Client 360 (`broker-clients/Profile.tsx`): upload to the client's file;
  notes and saved papers on the record. Notes also show on the
  document/policy detail (`broker-clients/Detail.tsx`) and the staff
  quotation detail (`broker-quotes/Detail.tsx`).
- Staff quote builder (`broker-quotes/RiskForm.tsx`): registration card
  upload fills year and emirate. The old "Scan a SAMPLE registration
  card" button stays.
- Staff motor claim intake (`broker-motorclaims/intake/IntakeForm.tsx`):
  registration card, licence and Emirates ID to the client's file. The
  police report reader is untouched.

- PF1 motor online journey, car step (`broker-funnel/StepCar.tsx`): "Or
  upload your own registration card" and "...test certificate" beside the
  existing sample-file buttons (kept). The card fills make, model, year,
  plate, plate emirate and chassis; the test certificate fills the test
  date and the chassis; the chassis note shows against the form and the
  other paper. The visitor can always go on.
- CO1 company requests (`broker-funnel/corporate/Parts.tsx`): the trade
  licence gets "Or upload your trade licence to read it"; the census and
  vehicle list upload shows the notes (missing dates of birth, duplicate
  members, duplicate plates, missing chassis) under the file chooser.
  CO1's own CSV reading is unchanged. The sample census and vehicle list
  use CO1's column names, so one file works on both.

### Left for the controller / other sessions

- PF2 (health journey) is not on `claude/broker-int` yet. It should
  import from `apps/web/src/broker-docread/index.ts`:
  `<DocumentUpload kind="emirates_id" context={{ purpose: "health" }}
  onRead={...} />` per member, `kind="salary_certificate"`, and
  `kind="passport_visa"` for the visa emirate. `onRead` gives
  `{ fields, notes, confidence }`. Or call the pure
  `readBrokerDocument(kind, { name, mime, bytes }, { today })`.
- EN1 start screen and any help page: add `<SamplesLink />` (exported
  from `broker-docread/index.ts`; links to `#/broker-docread/samples`).
  I did not touch the start screen.
- Arabic: the new strings are English only (Arabic is parked for this
  edition); one new Arabic line was added to `broker-portal/words-ar.ts`
  for the new heading.
- XLSX is read on the DocumentUpload panel; CO1's own census and vehicle
  list chooser still takes CSV only (its reader is CO1's).

## Decisions

- Notes are advice. Nothing disables a button: saving works with notes
  and with missing fields.
- The reader never looks at a file name. Bytes are read in memory and
  dropped; only fields and notes are kept (no file is stored).
- The client app's Documents page does not offer "Salary certificate"
  (the existing portal test forbids the word "salary" on that page); the
  staff Client 360 does.
- Real car makes already used by the demo book appear on the sample
  registration cards; people and companies are invented ("Demo").
- Dates are counted from civil days (no `Date`), against the demo's today
  (Tuesday 27 October 2026, `BROKER_TODAY`).

## Checks (real exit codes)

All run in the foreground or polled to the end; exit codes are real.

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 (again after the last merge) |
| `pnpm lines` | exit 0, "line length ok (max 80)" |
| demo-data vitest | not run: I did not touch `packages/demo-data` |
| Unit tests: all `tests/unit/broker-*`, `docread*`, `tenant-*`, module-state, module-boundary, arabic-audit, arabic-surfaces, style-rules, rtl-css, crm-removal, crm-boundary, boundaries, kernel-registry | 89 files, 1306 passed, 1 skipped (pre-existing), 0 failed |
| My unit tests (`broker-docread.test.ts`, `broker-docread-module.test.ts`) | 47 tests: each kind's fields from the SAMPLE files (PDF, picture, CSV, XLSX), every check rule with dates around 27 October 2026, never-block, intake of zip bundles, state, audit, areas |
| My browser spec `broker-docread` (desktop and phone) | 8 tests x 2 projects (16), all passed (shard `broker-docread`: exit 0). Covers the expired Emirates ID note and saving, the chassis note, a picture read and a photo not read, Client 360 and its task, the PF1 car step with own files, the CO1 census and trade licence, a bank seat refused |
| `docread` spec (bank, own bank build) | 12 passed, 12 skipped by design, exit 0 |
| `broker-docs` shard | 8 passed, exit 0 |
| Broker shard `E2E_COMPANY=broker ... broker` (includes the funnel, CO1, homes, quotes, motor claims, group medical) | 221 passed, 1 skipped, **4 failed: all `e2e/broker-campaigns.spec.ts:46` "create and send a campaign..."** (desktop and phone, both repeated blocks). The spec looks for the text "Sent here, simulated". That text does not exist anywhere in `apps/web/src` on `origin/claude/broker-int` (the campaigns and comms words moved on), so the spec fails on broker-int itself. I did not touch `broker-comms` or campaigns, and did not edit that spec. For the controller or CMP1 to fix. |
| Golden shard `golden` (no GOLDEN_WRITE) | passed, 2 of 2, exit 0, golden files unchanged |

The broker shard and golden shard ran on the code before the very last
merge of `claude/broker-int` (which only added other sessions' files);
after that merge I re-ran typecheck, `pnpm lines` and the unit tests of
this module and the boundary and registry tests, all green.


## What the presenter clicks

1. Sign in as the account handler. Open **Clients > Sample documents**
   (`#/broker-docread/samples`). Say: plain, fictional, marked SAMPLE.
2. Press **PDF** on "Emirates ID, EXPIRED" (and **Picture** if you want
   to show a photo). Also **Download all (zip)** for the whole pack.
3. Open **Clients**, choose a client, scroll to **Documents** and the
   upload panel. Choose paper **Emirates ID** and drop the file (or press
   **Choose a file**; on a phone **Take a photo**).
4. The preview and fields appear. Point at the amber note: "This Emirates
   ID expired on 3 March 2026. Ask for a current one." and "Worth
   checking". Say: it is a note, not a stop. Press **Save to the file**.
5. The saved paper and its note show on the client's record, and the
   handler has a task ("Check the papers: Emirates ID").
6. Pick **Vehicle registration card**, drop "Registration card, chassis
   differs...", then pick **Test certificate** and drop "Test certificate
   for the card above": the chassis note names both numbers.
7. As the client (sign in as a client), open **Documents**: "Add a paper
   to your file" is first. Upload the in-date Emirates ID picture: read
   perfectly, no notes. Upload any real photo: "I could not read this
   part: please type it." and the person types, then saves.
8. Optional: census sample (one missing date of birth) and the vehicle
   list on a company client.

Screenshots: `docs/broker/look/doc2/` (upload with the expired note,
saved paper, chassis note, the sample pack; at 1440x900 and 390x844).
