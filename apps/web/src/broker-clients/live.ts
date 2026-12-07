import { useMemo } from "react";
import { withReceipts } from "../broker-premiums/overlay";
import { useDemo } from "../demo/state";
import { brokerBook, type BrokerBook } from "./source";

/** The book as the story leaves it: payments made in the demo (a
 * client paying in the app, a back-office receipt) are in, so Client
 * 360 and its past-due figures agree with the premium book. */
export function useLiveBook(): BrokerBook {
  const { state } = useDemo();
  return useMemo(() => withReceipts(brokerBook(), state.bkPrem),
    [state.bkPrem]);
}
