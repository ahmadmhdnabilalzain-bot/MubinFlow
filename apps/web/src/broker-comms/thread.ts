import type { SentMessage } from "./state";

/** One line of a client's app conversation, as the app draws it. */
export interface AppLine {
  id: string;
  app: boolean;
  channel: SentMessage["channel"];
  direction: "in" | "out";
  at: string;
  body: string;
}

/**
 * The client's conversation in the app, from the one record the staff
 * also read: what the client wrote (direction "in", the client's own
 * side) and what staff sent them. Calls are left out (a call has no
 * words to read). Oldest first.
 */
export function storedThread(sent: readonly SentMessage[],
  clientId: string): AppLine[] {
  return sent.filter((m) => m.clientId === clientId && m.channel !== "call")
    .map((m): AppLine => ({ id: m.id, app: m.direction === "in",
      channel: m.channel, direction: m.direction ?? "out", at: m.at,
      body: m.body }))
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1
      : a.id < b.id ? -1 : 1));
}
