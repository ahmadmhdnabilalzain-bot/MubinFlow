import { useMemo } from "react";
import { useBook } from "../broker-book/hook";
import { brokerBook } from "../broker-clients/source";
import type { BrokerBook } from "./source";

/**
 * The broker data set for a screen (pure and deterministic: the same
 * book every time), cut down to the seat's own book (OB1): a salesperson
 * reads the messages of their own clients only.
 */
export function useBrokerBook(): BrokerBook {
  const { scoped } = useBook();
  return useMemo(() => scoped(brokerBook() as BrokerBook), [scoped]);
}
