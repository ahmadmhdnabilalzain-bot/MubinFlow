STATUS: PENDING (results are filled in below once the shards end)

# AI1: broker chat assistant

## What was built

One assistant, three sides, built from the app's data for that person only.

- `apps/web/src/broker-assist/` (new folder, broker company only):
  - `engine.ts` question to reply, by documented rules (deterministic,
    offline). Refuses scope-breaking questions first, then completes a
    waiting follow-up, then matches an intent (`parse.ts`).
  - `individual.ts`, `company.ts`, `staff.ts` reply builders; each reply
    says what it used ("From your policy ..., Standard network") and
    offers next-step buttons.
  - `ctx.ts` the one context: S1's client projection for an individual
    (`clientView` then `portalScope`), `company-scope.ts` for a company
    contact (counts and dates only, no member names, no medical claim
    detail), `staff-data.ts` for a staff seat (the Home page's own
    figures, by seat rights).
  - `AskDock.tsx` + `ask.module.css`: the floating "Ask", a side panel on
    a laptop and a full-screen sheet at 390 px, 44 px targets, tokens
    only, money drawn by `<Money/>` and text masked by `useMaskText`, so
    "Hide amounts" masks every figure. Every panel carries "Demo
    assistant: answers come from this demo's data; the live product uses
    an AI model."
  - `assist-bridge.ts`: broker staff questions also work on the existing
    staff Assistant page (called first by `assist/ai/demo-model.ts`,
    broker sector and staff seats only; the bank is untouched and
    anything the broker rules do not know falls through to the page's
    own rules).
- Mount: `App.tsx` (one lazy `AskDock`, broker sector only; the bank
  never renders it).
- Hand-offs (display only, nothing sent): `broker-portal/preset.ts`
  ("Show all on the network page" opens My network with the emirate and
  specialty set), `broker-comms/draft.ts` (a draft reminder opens the
  client's messages page with the words filled in). Both are in
  `state.reviewed.ts` for module-state.
- Data: two fictional specialty tags added so the owner's example has an
  answer (`packages/demo-data/src/broker/extra-w15b.ts`: Yasmin Demo
  Hospital adds paediatrics; Qasba Demo Medical Clinic adds
  orthopaedics).
- No new state keys, reducers or sections (the chat lives in the panel;
  a reload starts a new one), so no `kernel.expect.ts` change.
