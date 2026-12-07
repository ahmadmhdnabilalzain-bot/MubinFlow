import { useMemo } from "react";
import { buildBrokerBook } from "./source";
import type { BrokerBook } from "./source";

/**
 * The broker data set for one screen, built when the screen mounts
 * (pure and deterministic). Held in a hook, not a module variable, so
 * no page-load state outlives its screen.
 */
export const useBrokerBook = (): BrokerBook =>
  useMemo(() => buildBrokerBook(), []);

/** The demo's time for an answer recorded now. Given the demo clock (a
 * day and a time), the first answer is stamped with it; given a bare
 * day, the stamps start a minute after 09:00. Each answer kept moves it
 * on one minute, so later answers sort later. */
export function answerTime(at: string, kept: number): string {
  const day = at.slice(0, 10);
  const clock = at.length >= 16;
  const start = clock ? Number(at.slice(11, 13)) * 60
    + Number(at.slice(14, 16)) + kept : 9 * 60 + kept + 1;
  const m = Math.min(start, 23 * 60 + 59);
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${day}T${hh}:${mm}`;
}
