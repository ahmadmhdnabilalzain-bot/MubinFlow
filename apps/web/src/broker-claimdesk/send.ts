import type { BrokerBook, Claim } from "./source";
import type { Action, DemoState } from "../demo/state";
import type { Lang } from "../i18n/types";
import { sendActions as motorSend } from "../broker-motorclaims/sent";
import { pick, STEP_NOTE } from "../broker-medical-claims/words";
import type { MedStatus } from "../broker-medical-claims/state";
import type { Dispatch } from "./state";

/**
 * One press of "Send" on the desk, as the store actions it makes: the
 * desk's own dispatch record AND the claim's own step (the medical step
 * `sent-to-tpa`, or the motor claim's record `sent-to-insurer`), so
 * every page that reads the claim's status agrees at once. `undo` takes
 * the same press back, step and all. Pure: the caller supplies the
 * stamp (demo clock) and dispatches both lists in order.
 */
export interface SendPress {
  actions: Action[];
  undo: Action[];
}

export function sendPress(book: BrokerBook,
  state: Pick<DemoState, "brokerMc">, c: Claim, dispatch: Dispatch,
  lang: Lang): SendPress {
  const record: Action = { type: "broker-claimdesk-dispatch", dispatch };
  const unrecord: Action = { type: "broker-claimdesk-undispatch",
    claimId: c.id };
  if (c.kind === "motor") {
    const m = motorSend(book, state.brokerMc.cases, c.id, dispatch.at);
    return m === null ? { actions: [record], undo: [unrecord] }
      : { actions: [record, m.send], undo: [unrecord, m.undo] };
  }
  const step = { from: c.status as MedStatus, status: "sent-to-tpa" as const,
    by: dispatch.by, role: dispatch.role, at: dispatch.at,
    note: pick(STEP_NOTE["sent-to-tpa"], lang) };
  return { actions: [record, { type: "broker-medical-step",
    claimId: c.id, step }],
  undo: [unrecord, { type: "broker-medical-step", claimId: c.id, step,
    undo: true }] };
}
