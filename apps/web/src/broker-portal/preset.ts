import { useSyncExternalStore } from "react";
import type { Emirate, Specialty } from "./source";

/**
 * A hand-off from the chat assistant to "My network": the emirate and
 * specialty the customer was just shown, so "Show all on the network
 * page" opens the same filter. A counter says when it changed. Nothing
 * is stored; a reload forgets it.
 */
export interface NetworkPreset { n: number; emirate?: Emirate | undefined;
  specialty?: Specialty | undefined }

let current: NetworkPreset = { n: 0 };
const subs = new Set<() => void>();

export function setNetworkPreset(p: Omit<NetworkPreset, "n">): void {
  current = { ...p, n: current.n + 1 };
  subs.forEach((f) => f());
}

export function useNetworkPreset(): NetworkPreset {
  return useSyncExternalStore((f) => {
    subs.add(f);
    return () => { subs.delete(f); };
  }, () => current, () => current);
}
