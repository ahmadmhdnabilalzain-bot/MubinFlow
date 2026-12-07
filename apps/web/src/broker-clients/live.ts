import { useMemo } from "react";
import { withCancelled } from "../broker-premiums/cancel";
import { withFunnel } from "../broker-funnel/overlay";
import { useDemo } from "../demo/state";
import { brokerBook, type BrokerBook } from "./source";

/** The book Client 360 reads: the data set (with the policies cancelled
 * in the story) plus the clients who bought
 * from the public quote journey (their policy, vehicle and invoice). */
export function useClientsBook(): BrokerBook {
  const { state } = useDemo();
  return useMemo(() => withCancelled(withFunnel(brokerBook(),
    state.brokerFunnel), state.bkPrem), [state.brokerFunnel,
    state.bkPrem]);
}
