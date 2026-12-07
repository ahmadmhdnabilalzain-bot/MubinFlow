import type { BrokerClient } from "./types";

/**
 * Supplement for W4 (documents and onboarding): data F0b does not hold.
 * FICTIONAL. The driving licence number is invented from the client's
 * id, so it is the same on every load and matches no real licence.
 */
export function licenceNumberOf(c: Pick<BrokerClient, "id">): string {
  let h = 7;
  for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) % 100000000;
  return `DL-${String(h).padStart(8, "0")}`;
}
