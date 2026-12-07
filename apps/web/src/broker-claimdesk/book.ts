import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { BrokerBook } from "@payroll/demo-data/broker/types";

/**
 * The broker data set, built once per page load (it is pure and
 * deterministic, so the cache holds nothing of the story).
 */
let cached: BrokerBook | null = null;

export function deskBook(): BrokerBook {
  cached ??= buildBrokerBook();
  return cached;
}
