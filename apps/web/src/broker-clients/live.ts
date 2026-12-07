import { useMemo } from "react";
import { withFunnel } from "../broker-funnel/overlay";
import { useDemo } from "../demo/state";
import { brokerBook, type BrokerBook } from "./source";

/** The book Client 360 reads: the data set plus the clients who bought
 * from the public quote journey (their policy, vehicle and invoice). */
export function useClientsBook(): BrokerBook {
  const { state } = useDemo();
  return useMemo(() => withFunnel(brokerBook(), state.brokerFunnel),
    [state.brokerFunnel]);
}
