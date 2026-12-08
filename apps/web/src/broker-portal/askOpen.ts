import { useSyncExternalStore } from "react";

/**
 * A request from a page to open the floating assistant (Home's "Ask
 * the assistant" tile). A counter says when it was asked; the assistant
 * (broker-assist/AskDock.tsx) opens each time it grows. Nothing is
 * stored; a reload forgets it.
 */
let asked = 0;
const subs = new Set<() => void>();

export function openAssistant(): void {
  asked += 1;
  subs.forEach((f) => f());
}

export function useAssistantAsked(): number {
  return useSyncExternalStore((f) => {
    subs.add(f);
    return () => { subs.delete(f); };
  }, () => asked, () => asked);
}
