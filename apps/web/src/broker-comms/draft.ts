/**
 * A hand-off from the staff assistant: the words of a draft message,
 * kept for the one client page that takes them. Nothing is sent and
 * nothing is stored on disk; a reload forgets it. Taking it clears it.
 */
let held: { clientId: string; text: string } | null = null;

export function holdDraft(clientId: string, text: string): void {
  held = { clientId, text };
}

/** The held words for this client, once; null when there are none. */
export function takeDraft(clientId: string): string | null {
  if (held === null || held.clientId !== clientId) return null;
  const t = held.text;
  held = null;
  return t;
}
