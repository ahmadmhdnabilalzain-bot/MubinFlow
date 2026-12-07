# MubinFlow handover

Written 7 December 2026 from LEDGER.md (sections 25 to 29zb), the 2 Dec
handover (sections 0 and 10) and the archive. Dates follow each claim.
"Not checked" means not re-verified for this file.

## Open risk: the repository is public

- The GitHub repository is public (GitHub search, 7 Dec 2026), and so
  is MubinFlow-Marketing-. Anything in history is visible to anyone.
- The gitleaks history scan has not run in CI (LEDGER 29zb, 4 Dec).
  A local rerun found 0 findings.

## What the product is

- MubinFlow: one app for UAE companies, with modules for people, pay,
  time, hiring, leave, exits, finance, sales, stock and projects
  (LEDGER 24eb, 30 Nov; 29a, 3 Dec).
- Each client gets it fitted to how it works, sold per client with no
  fixed package (LEDGER 29h, 3 Dec, owner).
- Demo company: fictional "Zarqan Demo Bank" (archive, 29 Nov).

## Current state (7 Dec 2026)

- Public website https://mubinflow.ae: deployed 4 Dec (LEDGER 29y,
  29za). HTTP 200 on 7 Dec 2026 (checked). Contact messages are queued,
  then sent in the background by a cron sweep.
- Demo app on Render, hr-payroll-demo-site-223y (srv-dc3urhajnfac73avp20g).
  Web build only, fictional data. HTTP 200 on 7 Dec 2026 (checked).
  Last deploy recorded: 2 Dec, commit c07ddd008, the new design.
  No demo deploy is recorded after 2 Dec.
- Backend packages/api (Hono, PostgreSQL) is built and merged (archive,
  26 Nov; not re-checked). No deployment of it is recorded.
- Engine, WPS and contract packages are built (LEDGER 29, 3 Dec).
- Arabic for the app is parked by the owner (2 Dec). Do not work on it
  until the owner brings it back.

## Source branch

- Source: claude/quirky-wozniak-b7xkvr, the GitHub default branch
  (local main-merged tracks it; both at 3effd405a on 7 Dec 2026).
- Website work came in by PR #4 (claude/mubinflow-finish), merged 4 Dec.

## Standing rules

- No deploy, no push to the tracked branch, no pull request, without
  the owner's plain word. Each deploy needs its own yes (2 Dec, s.2).
- Render: touch only hr-payroll-* resources. Never touch manar-erp, the
  two cron jobs or qdt-hub-preview named in the 2 Dec handover (s.2).
- Website deploy order: sender Worker, then Pages, then monitor (LEDGER
  29y, 4 Dec). This replaces the 3 Dec order.
- Wording: British spelling. Never "approved" in anything a user reads;
  use "sign off", "book" or "decline". No prices, promised dates,
  compliance, certification or authority claims. No competitor or vendor
  names on screens. The client is "the bank" (2 Dec; 29 Nov).
- Demo data is fictional only. IT sees no pay (29 Nov, not re-checked).
- Website: no cookies, no storage, no third-party request (LEDGER 29j).
  Its accent #f7c948 is approved for the website only (3 Dec).
- Record every decision in LEDGER.md. Never ask for passwords or tokens.
  Delegate to sub-sessions, never background sub-agents; Haiku or
  Sonnet only, never two writing the same files (owner, 7 Dec).
- Never stop another agent's process. Load above about 40 makes tests
  fail falsely (29 Nov).

Numbers that must never change (2 Dec, s.5):
- net 933,730.94; gross 938,680.94; bank file 908,430.94
- held 25,300.00; Oct vs Sep -19,669.06; leaver 191,702.27
- hiring totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00
- HR "Waiting for a decision": 4

## Open items: the app

1. Arabic parked (2 Dec): English hints on #/setup/migration/fields,
   appraisal tiles read "of 16 16", no native review.
2. Look: the 2 Dec walks covered 15 pages only. No page-by-page pass yet.
3. The four device tests (apps/web/e2e/devices.spec.ts) have never run.
   CI runs Chromium only; site-scan's WebKit run covers the website.
4. An owner who also holds a support seat is refused a normal sign-in.
   The stricter reading stands unless the owner says otherwise.
5. Unmerged at 3effd405a (checked 7 Dec): claude/s3-sales-ledger
   (review NOT READY; owner decisions H1, H4), claude/s2-perf-2 (missed
   targets), 11 walkfix-* branches (largest 14, 18 and review-b overlap,
   so merge with care), review-c. All tips are 1 to 2 Dec.
6. UAE national pension: the engine exists, but the pay run passes
   gpssa: null (packages/api/src/payroll/run-input.ts:73). Starred in
   the sales PDF as delivered at handover (LEDGER 25b).

## Open items: the website

1. The form's answer time is not measured (LEDGER 29y).
2. Privacy notice and terms are engineering drafts; the owner's legal
   check is owed. Arabic privacy text had automated review only (29z).
3. The Facebook footer link is a share link (29v). Not checked if done.
4. The owner has not ruled on the demo-only claims (29n).
5. Safari, Firefox and real devices are not verified for launch (29n).
6. Keep the Search Console TXT record on the zone (29y).
7. .github/workflows/site.yml runs on PRs and pushes to main; there is
   no main branch, so a direct push to the default branch skips it.

## Limits before real client data

The 26 Nov gaps, checked against the code at 3effd405a on 7 Dec (read
only; no tests run). Paths under packages/api/src unless deploy/.
- Still open: an invite is accepted by whoever holds the token, with no
  email check (routes/users.ts:107). Backups are not encrypted or copied
  off the host (deploy/backup.sh:109). The API image runs TypeScript
  through tsx, no compile step (deploy/Dockerfile).
- Partly: pay-run hash is keyed only for IBAN and labour id; salary
  amounts are hashed unkeyed and gross is in clear (payroll/snapshot.ts,
  migrations/007). Upload scanning is a hook with a test-only scanner,
  so production runs none (files/scan.ts). KMS adapter is built but not
  wired (crypto/kms.ts). Only two jobs run in-process; notifications,
  webhooks and the WFH purge need an external schedule, none exists.
- Fixed: rate limiting (http/rate-limit.ts, http/auth-throttle.ts);
  sign-in lockout abuse; master-key rotation (crypto/rotate.ts).
- Unchanged (not code): no external pen test; income tax, ILOE,
  bonuses and notice pay not computed; WPS layout from two bank guides
  only; PDPL notice needs counsel; real payroll waits for the owner.

## How to run and verify

Commands read from the package.json files on 7 Dec 2026. Not run here.

    pnpm install
    pnpm check          lines, typecheck and tests, all packages
    pnpm lines          80-character limit
    pnpm demo           add -- --lang ar for Arabic
    pnpm sif -- packages/wps/samples/batch.json --out out
    pnpm web            dev server for apps/web
    pnpm api:dev        needs DATABASE_URL, MIGRATE_DATABASE_URL,
                        PAYROLL_MASTER_KEY and RECEIPTS_DIR
    pnpm e2e            browser tests; shards: e2e-shard.mjs list
    cd site && pnpm install && pnpm check   (website gate)

Gate rule (2 Dec, s.6): run each package with its own exit code. Never
read a result after a pipe. Not checked: whether pnpm check passes today.

## Where to read more

- docs/HANDOVER-2026-12-02.md (sections 0, 10); LEDGER.md from line 6845.
- docs/HANDOVER-ARCHIVE-2026-12-04.md: old layouts and limits. Where it
  conflicts with this file, this file wins.
- docs/CONTROLLER-HANDOVER-2026-12-01.md; docs/design/; site/README.md.

## Unclear, ask the owner

1. Launch. site/launch.json says "launched": true (commit 0a93fb6fb,
   3 Dec). LEDGER records no owner decision to launch, and 29n lists
   launch items as open. Is the site launched?
2. PR #4 merge and deploy, 4 Dec. The 2 Dec rule needs the owner's
   plain word. LEDGER does not record who gave it.
3. Palette. The app rule is "ink, paper and grey only" (29 Nov). The
   2 Dec design keeps one 2 px border on purpose. Does the rule stand?
4. Native Arabic read: who gives it for the app and the website?
5. The demo's next deploy. The branch now has website work on top of
   c07ddd008. Which commit should ship?
6. Support-seat rule (app item 4): keep refusing an owner who also
   holds a support seat?
7. The repository is public: should the history gitleaks scan run first?
