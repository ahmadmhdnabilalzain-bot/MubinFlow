STATUS: DONE

# CMP1: broker campaigns

## What was built
Module `broker-campaigns` (broker sector only; gm and manager seats).
Route `#/broker-campaigns` (list), `#/broker-campaigns/new`,
`#/broker-campaigns/<id>` (results). Nav entry under Insurance > Sales.

- Files: `apps/web/src/broker-campaigns/` (model, audience, people,
  message, seeded, results, links, state, audit, tasks, hooks, screens,
  css, kernel.expect), `apps/web/src/broker-funnel/link.ts` (shared
  contract, exact content), `kernel/people-port.ts` + `crm/people-port.ts`
  (the CRM wires leads and contacts into a port, so no outside file
  imports the crm folder).
- New campaign: name, goal, line, channel, message with {first name},
  {link}, {handler} and preview; audience filters (leads, contacts,
  clients; cover held or not; renewal month; emirate; owner; people or
  companies). Withdrawn marketing consent is left out and counted with
  the reason. Send is simulated: each recipient gets
  `quoteHref(quoteToken({leadId, campaignId, line}))`, the message is
  logged on their messages (client conversation, "simulated"), and the
  open link `quoteHref(line)` is shown with a Copy button.
- Results: sent, opened, started, saw quotes, bought; conversion per
  step; premium won and expected commission; people per step with
  personal links; "Follow up" makes handler To-do tasks for people who
  started and did not buy (once per person).
- Four past campaigns, worked out from the book (a "bought" is a client
  who really took cover after the send day; premium and commission are
  those policies' own). No policy or pinned figure changed.
- `campaignLinks(state): QuoteLink[]` exported from `links.ts`.
- Journey hook for PF1: dispatch `broker-campaign-event`
  ({campaignId|null, leadId, line, step, premiumFils, commissionFils});
  results include these at once. `lead-source.ts` gives the source and
  note for a journey lead; the lead pages show "Campaign: <name>" or
  "Online, open link" from the first note line.

## Decisions and open items
- PF1 had not landed on broker-int at my last merge: personal-link
  prefill and sale attribution are not wired from the journey side yet;
  the event action and `campaignLinks` are the hook. A campaign sent in
  the demo shows only "sent" until the journey reports events.
- Consent: read the same data the consent page reads (data set answers
  plus `brokerConsentAdded`); CS1's single store was not on broker-int.
  Leads and contacts have no consent record, so they count as no answer
  and are included; only a withdrawn answer excludes.
- Messages to leads and contacts are logged in the same sent list but no
  page shows them yet (only client conversations exist).
- Tests changed by addition only: kernel-registry task list gains
  `broker-campaigns`; boundaries allow-list gains one line;
  module-state gains the port with a reason.

## What the presenter clicks
1. Sign in as the principal broker; Insurance > Sales > Campaigns.
2. Read the four past campaigns: sent, opened, started, saw quotes,
   bought, premium won.
3. Open "Motor renewal reminder, autumn": conversion at each step,
   expected commission, people per step with their own links.
4. Press Follow up: tasks are made for the people who started but did
   not buy; they appear under the campaign.
5. Back, New campaign: name it, pick goal "Cross-sell medical to motor
   clients"; read the preview and the counts, including how many were
   left out for withdrawn marketing consent.
6. Send (Demo: nothing is sent); land on the results with the sent count.
7. Open a recipient's Messages: the message with their personal link.
8. Copy the open link for a social post.
9. Sign in as a producer: the page is refused. Bank company: not there.

## Checks
- `pnpm -r typecheck`: exit 0.
- `pnpm lines`: exit 0 (max 80).
- Unit: tests/unit/broker-*, crm-*, module-state, arabic-*, style-rules,
  rtl-css, boundaries, kernel-registry, tenant-* (includes crm-removal,
  crm-boundary, broker-p1-consistency, broker-campaigns): 91 files,
  1303 passed, 1 skipped, exit 0 (after the last merge of broker-int).
- Browser spec broker-campaigns (desktop and phone, 390 px) and
  broker-comms against my server: 24 passed.
- Broker shard (`E2E_COMPANY=broker ... broker`): 0 not passed, exit 0.
- Bank crm shard: 0 not passed, exit 0.
- Golden shard (no GOLDEN_WRITE): first run, the hr walk hit the 10
  minute test timeout while the machine was busy (gm passed); the rerun
  alone passed both walks, exit 0. No golden file touched.
- Looks: docs/broker/look/cmp1/ (list, new, results; 1440x900 and
  390x844).
