import { useMemo } from "react";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { BrokerBook } from "@payroll/demo-data/broker/types";
import { useToast } from "../ui/Toast";
import { useDemo } from "../demo/state";
import { baseCase, link, type Linked } from "./source";
import type { McCase } from "./state";
import type { Stepped } from "./flow";

/** The broker data set, built once per screen (pure, about 30 ms). */
export function useBook(): BrokerBook {
  return useMemo(() => buildBrokerBook(), []);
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
  const claim = book.claims.find((x) => x.id === id && x.kind === "motor")
    ?? null;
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
