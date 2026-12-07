import { useMemo } from "react";
import { useBook as useMyBook } from "../broker-book/hook";
import { useToast } from "../ui/Toast";
import { useDemo } from "../demo/state";
import {
  baseCase, buildBrokerBook, link, motorClaims, type BrokerBook,
  type Linked,
} from "./source";
import type { McCase } from "./state";
import type { Stepped } from "./flow";
import { withMotorSent } from "./sent";

/** The broker data set, built once per screen (pure, about 30 ms). */
export function useBook(): BrokerBook {
  const { state } = useDemo();
  const { scoped } = useMyBook();
  const cases = state.brokerMc.cases;
  return useMemo(() => {
    const book = buildBrokerBook();
    // A send from the claims desk is on the claim's own record. A
    // salesperson reads the claims of their own clients (OB1).
    return scoped({ ...book, claims: withMotorSent(book.claims, cases) });
  }, [cases, scoped]);
}

export interface Loaded {
  linked: Linked;
  c: McCase;
}

/**
 * A claim's data-set facts and its working record: what the store holds
 * if the claim was touched here, else the record worked out from the
 * data set. Null for an id that is neither.
 */
export function useLoaded(book: BrokerBook, id: string): Loaded | null {
  const { state } = useDemo();
  const kept = state.brokerMc.cases[id];
  const claim = motorClaims(book).find((x) => x.id === id) ?? null;
  const policyId = kept?.policyId ?? claim?.policyId;
  if (policyId === undefined) return null;
  const linked = link(book, policyId, claim);
  if (linked === null) return null;
  const c = kept ?? baseCase(linked);
  return c === null ? null : { linked, c };
}

/** Store a step and say so (with an undo where the step has one). */
export function useStep(): (s: Stepped, say: string) => void {
  const { dispatch } = useDemo();
  const toast = useToast();
  return (s, say) => {
    dispatch({ type: "brokermc-step", step: s.step, next: s.next,
      what: s.what });
    toast.show(say);
  };
}
