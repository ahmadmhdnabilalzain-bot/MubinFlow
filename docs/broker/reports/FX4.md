STATUS: DONE

# FX4: customer app fixes (AW11 findings 2, 11, 12, 13, 14, 15, 17, 18, 19)

Branch `claude/broker-fx4`, from `claude/broker-int` (82954173, still the
tip when merged before the last checks). Pictures: `docs/broker/look/fx4/`
(1440 and 390 wide: home bottom, network, cover motor and medical,
documents, messages, assistant). New tests: `tests/unit/broker-fx4.test.ts`
(tile targets, excess rule, PDF text, thread story) and
`e2e/broker-fx4.spec.ts` (in the security-controls shard).

## Per finding

| # | What changed | How checked |
|---|---|---|
| 2 | Quick action now opens `#/client/cover/network` (a word the client route map already allowed): My cover, scrolled to "My network", showing hospitals for the medical policy and garages for the motor one. The assistant's "Show all on the network page" link uses the same route (one-line change in `broker-assist/individual.ts`, which the old route would have broken). | unit + e2e (heading in view, no refusal); broker-assist spec passes |
| 11 | "Ask the assistant" tile opens the floating assistant in place (`broker-portal/askOpen.ts`, `Card` gained an optional `onClick`); "Coming next" removed from this page. | e2e: panel opens, no "Coming next" |
| 12 | Page bottom padded in the client shell; assistant "Close" no longer shrinks (`flex: none`, side padding). | e2e at 390: last content above the Ask button; Close text fits |
| 13 | My cover shows the network of the policy being read: hospitals under medical, garages under motor (`MyNetwork only=`). Garage emirate defaults to the client's own (Faisal's is Abu Dhabi, so the AW11 picture was already his own). | e2e |
| 14 | Row "Excess" with the rule beside it, taken from the same terms record as the terms text ("applies only when you are at fault" / "on every claim"). | unit + e2e |
| 15 | "GCC cover" kept in capitals in the add-on sentence. | unit |
| 17 | Certificate, schedule and receipt PDFs (official `src/pdf` path): plain dates ("10 October 2026"), label "Policy schedule", reference and file name from the policy number (no record id like pol-076), motor certificate carries vehicle, plate and insured value. SAMPLE marking kept. | unit reads the PDF text |
| 18 | Each paper shows "Holder: name". "Add a paper": the drop zone heading is "Upload the file" when a picker is shown, so "Emirates ID" is not repeated. Aria labels unchanged. | unit + e2e |
| 19 | Sample threads: one story per household (welcome once, request, papers sent, thanks, premium reminder, "I will pay this week", details check, then distinct app questions); replies always answer the line before; calls carry a summary (no blank "Phone call"). Random draws kept, so dates, channels and the 605 count are unchanged. Messages sent in the app show "You, App" and "Demo: nothing was sent. Your handler replies within one working day." | demo-data tests, unit, e2e |

Not done (outside this list): 16, 20 to 29.

## Assertions changed

None weakened. No existing assertion was edited. Existing broker-docread, broker-assist and portal specs pass unchanged.

## Checks

| Check | Result |
|---|---|
| `pnpm lines` | exit 0 |
| `pnpm -r typecheck` | exit 0 |
| vitest (broker-*, module-*, kernel-registry, boundaries, arabic-audit, ui-conformance, pdf-official, style-rules) | 89 files, 1280 passed (plus broker-fx4: 10) |
| packages/demo-data vitest | 945 passed |
| `e2e-shard verify` | exit 0 |
| security-controls (4485) | 96 passed, 2 failed: `broker-portal.spec.ts` "the handler shares, the client accepts, the producer binds" (desktop, phone). Fails the same on untouched `claude/broker-int`. |
| broker (4482, `--timeout=45`) | 303 passed, 1 skipped, 6 failed: `broker-fx1.spec.ts` lines 64, 96, 197 (desktop, phone). Same 6 fail on untouched `claude/broker-int`. |
| golden (4481) | 2 passed, byte-identical |

The seven failing tests (three in broker-fx1, one in broker-portal; each on both projects) are not in the customer pages touched here; I did not change them.
