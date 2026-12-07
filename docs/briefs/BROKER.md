# Broker edition: shared brief for every sub-session

Read docs/briefs/WORKER-RULES.md on this branch FIRST, then this file.
From WORKER-RULES.md apply "Hard rules" and every rule after it; skip
its "Start" steps 1 and 3 (they point at an older build list). Where
the two files differ, this file wins. No sub-agents. Do NOT use send_message.
No pull request, no deploy. Push only to your own branch.

## What we are building

The next client is a UAE insurance BROKER selling motor and medical
cover. A broker places a client's risk with insurers and earns
commission from them; it does not carry the risk itself. We add a
broker edition: a new demo company with its own sector, data and
modules. The bank demo (Zarqan Demo Bank) does not change at all.

## Integration line

All work starts from `claude/broker-main`. The controller merges
finished branches into it. Fetch it, branch from it:

    git fetch origin claude/broker-main
    git checkout -B <your branch> origin/claude/broker-main
    pnpm install --frozen-lockfile

## The bank must not move (checked on every merge)

- The bank's headline figures stay exactly as they are (net
  933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held;
  Oct vs Sep -19,669.06; leaver 191,702.27; HR "4 waiting").
- `apps/web/e2e/golden/*` stays byte-identical. Never regenerate it.
- Every new module is ON for the broker sector only and OFF for bank,
  insurer and sme (sector defaults in the module registry). A bank
  seat must never see a broker page, link or tile.
- Never edit an existing test to make it pass. Never weaken, skip or
  delete a test. Never add an allow-list or baseline entry.

## Product language (applies to every word a user reads)

- UAE only. British spelling. Never the word "approved" (use sign
  off, accept, place, bind, issue, decline).
- FICTIONAL data only. Every insurer, health administrator (TPA),
  hospital, garage, client, company and person is invented. Every
  company name carries the word "Demo" (pattern: "Najma Demo
  Insurance"). Never a real UAE insurer, TPA, hospital, bank, card
  wallet or instalment brand. Payment options read "card, wallet or
  instalments".
- No prices of the product, no promised dates, no compliance,
  certification or authority-acceptance claims. The product TRACKS
  deadlines, consent and an audit trail; it never says "compliant",
  "meets DHA/DOH rules" or "avoids fines". Name an emirate ("Dubai:
  medical cover needed for the visa") but no authority name and no
  fine amounts.
- No competitor names. No police or licensing authority names or
  logos, and no claim of a link to any government system.
- Integrations are SIMULATED with fictional data and say so in one
  plain line ("Demo: quotes come from the sample insurer panel"): the
  insurer quoting panel, calls, SMS, email, WhatsApp, document
  scanning, payment links, instalments. Never claim a live connection.
- Sample documents (vehicle registration card, Emirates ID, driving
  licence) are drawn plainly, carry "SAMPLE - fictional" across them,
  and never copy an official card's artwork, emblem or layout.

## Code rules (unchanged)

Lines <= 80. Type tokens 12/13/15/17/22/28/56 px. 44 px to press.
Hover only inside @media (hover: hover). Money in integer fils, worked
out with the engine (`fils`, `mulDiv`). "Hide amounts" masks every
money figure. No Date.now()/new Date() outside main.tsx (read the
demo clock). New pages use the kit (apps/web/src/ui/kit) and the
templates (apps/web/src/ui/templates), as the restyled modules do.
Copy the structure of an existing module (apps/web/src/commissions is
a good small example: module.ts, module.ui.tsx, areas.ts, audit.ts,
docs.ts, kernel.expect.ts). Seats: reuse the existing seats (gm =
principal broker, manager = sales team manager, employee = producer
or account handler, finance_officer and accountant = back office,
hr, it). Do not add new seat roles.

## Skills to load (owner's instruction: always load the skills that help)

Load these with the Skill tool where your session lists them (skip
any it does not list, and say so in your report). Load each before
the step it serves, not all at the start.

| Who | Skills |
|---|---|
| Everyone building a screen | ui-consistency:finding-patterns before the first screen; ui-consistency:implementing while building; ui-consistency:verifying before the report; vectorlab-ux-skills:viewports (phone and laptop); vectorlab-ux-skills:empty-states, :errors and :labels where they apply |
| Forms (W4, W7, W12b, W13a, W13b, W15a) | vectorlab-ux-skills:forms; ui-ux-behaves:ui-ux-form |
| Tables and comparisons (W1, W2, W9a, W9b, W12b) | ui-ux-behaves:ui-ux-table; vectorlab-ux-skills:page-patterns |
| Dashboards (W10) | dashboard-design:data-display; dashboard-design:dashboard-layout; dataviz |
| Client portal and seats (W15a, W15b, J1) | intuitive-software-design:multi-role-workflow; vectorlab-ux-skills:page-patterns |
| Access rules (W15a, F0a) | soundcheck:broken-access-control |
| Pure logic and money (W9a, W9b, W12a, W13c, W7) | superpowers:test-driven-development |
| Every word a user reads (all, especially DB1 to DB8) | writing-quality:claim-boundary-checker (no compliance or authority claims) |
| Debugging a failing test | superpowers:systematic-debugging |

## Tests you add

Every module you add has unit tests (apps/web/tests/unit/<name>.test.ts
or the package's tests) and at least one browser spec
(apps/web/e2e/broker-<name>.spec.ts) that opens its pages as the seats
that may see them, at desktop and phone, and checks: the heading, one
real figure, no sideways scroll, and that Hide amounts masks money.
Also check that a bank seat is refused or never sees the link.

## Checks before you report (FOREGROUND, real exit codes)

`pnpm -r typecheck`; `rm -rf apps/web/e2e-progress; pnpm lines`;
unit tests of the folders you touched (batches under 8 minutes, whole
files, never `-t`); your new browser specs (serve with
`node scripts/e2e-shard.mjs serve` from apps/web); and the golden
shard `node scripts/e2e-shard.mjs golden` WITHOUT GOLDEN_WRITE, which
must pass unchanged. Start long runs detached with nohup and WAIT in
the foreground by polling; do not end your turn before your report
is pushed.

## Report

Commit `docs/broker/reports/<ID>.md` on your branch and push. First
line `STATUS: DONE` or `STATUS: NOT DONE: <why>`. Then: what you
built (routes, files), which owner features it covers, decisions you
made, the real exit code of every check, and anything left open.
Commit and push as you go so partial work is kept.
