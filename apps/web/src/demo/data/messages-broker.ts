import type { ChatSeed } from "./messages-types";

/**
 * The staff chats as a broker office reads them (broker edition, B1).
 * The bank's seed is never edited: these lines are laid over the few
 * messages that read as a bank (a payments desk, branches), by message
 * id, while the broker workforce is active (messages.ts picks). Every
 * other message is the seed's own. Invented; British spelling.
 */
export const BROKER_CHAT_TEXT: Readonly<Record<string, string>> = {
  "dm-shift-2": "Yes, that works for the team. Put the swap in and I " +
    "will sign it off.",
  "ch-team-4": "Reminder: the claims desk opens at 08:00 sharp this week.",
  "ann-branches": "Office teams: on the National Day eve both offices " +
    "close at 13:00. The roster has the cover shifts.",
};

/** The seed with the broker's lines in place of the bank's. */
export function brokerChat(seed: ChatSeed): ChatSeed {
  return { ...seed, messages: seed.messages.map((m) =>
    BROKER_CHAT_TEXT[m.id] === undefined ? m
      : { ...m, text: BROKER_CHAT_TEXT[m.id]! }) };
}
