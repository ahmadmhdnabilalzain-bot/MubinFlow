import { useMemo } from "react";
import { buildBrokerBook } from "./source";
import type { BrokerBook } from "./source";

/**
 * The broker data set, built once per screen (pure and deterministic:
 * the same book every time). Kept in the screen, not at module level.
 */
export function useBrokerBook(): BrokerBook {
  return useMemo(() => buildBrokerBook(), []);
}
