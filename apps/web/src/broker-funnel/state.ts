import type { Journey } from "./types";

/**
 * The public quote journeys in the demo store (broker edition, PF1).
 * One row per visitor's journey, kept by id in the order they began.
 * The row is the visitor's own record: what they typed, what they
 * chose and, once paid, the numbers of the policy, receipt and
 * certificate. The sales desk's rows (lead, opportunity, placement)
 * are written by their own steps in the CRM from the same facts; this
 * slice never reads them.
 */
export interface FunnelState {
  journeys: Record<string, Journey>;
  /** Ids in the order they began (newest last). */
  order: string[];
  /** Next number for a journey id. */
  next: number;
}

export interface BrokerFunnelSlice { brokerFunnel: FunnelState }

export const FUNNEL_INITIAL: BrokerFunnelSlice = {
  brokerFunnel: { journeys: {}, order: [], next: 1 } };

export type FunnelAction =
  /** A journey row is written whole (made, edited or paid). */
  | { type: "funnel-put"; journey: Journey; by: string; on: string }
  /** Take a row back to its earlier copy (the undo of a step). */
  | { type: "funnel-restore"; id: string; prev: Journey | null };

export const journeyId = (n: number): string =>
  `fj-${String(n).padStart(4, "0")}`;

const numOf = (id: string): number => {
  const m = /^fj-(\d+)$/.exec(id);
  return m === null ? 0 : Number(m[1]);
};

export function reduceFunnel<S extends BrokerFunnelSlice>(s: S,
  a: FunnelAction): S {
  const f = s.brokerFunnel;
  switch (a.type) {
    case "funnel-put": {
      const id = a.journey.id;
      if (!/^fj-\d+$/.test(id)) return s;
      return { ...s, brokerFunnel: { journeys: { ...f.journeys,
        [id]: a.journey },
      order: f.order.includes(id) ? f.order : [...f.order, id],
      next: Math.max(f.next, numOf(id) + 1) } };
    }
    case "funnel-restore": {
      const journeys = { ...f.journeys };
      if (a.prev === null) delete journeys[a.id];
      else journeys[a.id] = a.prev;
      return { ...s, brokerFunnel: { ...f, journeys,
        order: a.prev === null ? f.order.filter((x) => x !== a.id)
          : f.order } };
    }
  }
}

/** The journeys, oldest first. */
export const journeysOf = (f: FunnelState): Journey[] =>
  f.order.flatMap((id) => f.journeys[id] ?? []);
