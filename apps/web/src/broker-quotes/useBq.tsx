import { useDemo, type Action } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { useToast } from "../ui/Toast";
import type { Quotation } from "../quotebuilder";
import { quoteOf } from "./model";
import type { BqBinding, BqMeta, BqStep } from "./state";

/** The sales desk's side of an acceptance (broker only). */
export interface Desk {
  accept: Extract<Action, { type: "broker-desk-accept" }>;
  undo: Extract<Action, { type: "broker-desk-unaccept" }>;
}

/**
 * The steps a screen takes on a quotation: each writes the store (and so
 * the audit trail) and shows a toast with an undo that puts the earlier
 * copy back. The demo's date and the signed-in person come from the
 * maker-checker helper, as in the other modules.
 */
export function useBq() {
  const { state, dispatch } = useDemo();
  const mc = useMakerChecker();
  const toast = useToast();
  const bq = state.brokerQuotes;
  const allowed = state.role === "gm" || state.role === "manager" ||
    state.role === "employee";
  const put = (step: BqStep, q: Quotation, say: string, o: {
    meta?: BqMeta; detail?: string; bind?: BqBinding;
    desk?: Desk } = {}): void => {
    const prev = quoteOf(bq, q.id);
    dispatch({ type: "bq-put", step, q, by: mc.makerId, on: mc.today,
      ...(o.meta === undefined ? {} : { meta: o.meta }),
      ...(o.detail === undefined ? {} : { detail: o.detail }),
      ...(o.bind === undefined ? {} : { bind: o.bind }) });
    if (o.desk !== undefined) dispatch(o.desk.accept);
    // A quotation made for a sales opportunity is linked to it, so the
    // opportunity may enter "Quote comparison".
    const link = o.meta?.crmOppId;
    if (link != null && (step === "create" || step === "save" ||
      step === "issue")) {
      dispatch({ type: "broker-desk-link", oppId: link, quoteId: q.id,
        by: mc.makerId, on: mc.today });
    }
    toast.show(say, () => {
      dispatch({ type: "bq-undo", id: q.id,
        prev: step === "create" ? null : prev,
        ...(o.bind === undefined ? {} : { unbindOpp: o.bind.oppId }) });
      if (o.desk !== undefined) dispatch(o.desk.undo);
    });
  };
  return { bq, state, dispatch, today: mc.today, by: mc.makerId, put,
    allowed, readOnly: state.readOnly };
}
