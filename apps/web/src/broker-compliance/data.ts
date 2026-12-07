import { useMemo } from "react";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { BrokerBook } from "@payroll/demo-data/broker/types";

/**
 * The broker data set for one screen, built when the screen mounts
 * (pure and deterministic). Held in a hook, not a module variable, so
 * no page-load state outlives its screen.
 */
export const useBrokerBook = (): BrokerBook =>
  useMemo(() => buildBrokerBook(), []);

/** The demo's time for an answer recorded now: the broker's date, then
 * one minute per answer kept, so later answers sort later. */
export function answerTime(today: string, kept: number): string {
  const m = Math.min(9 * 60 + kept + 1, 23 * 60 + 59);
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${today}T${hh}:${mm}`;
}
