/**
 * The two page subtitles of Home's notices and tasks pages. The bank
 * (and any company that is not a broker) keeps the shipped words, byte
 * for byte; the broker company says what a broker office does. English
 * only: Arabic for the broker edition is parked, so Arabic keeps the
 * shipped line.
 */
export type InboxLede = "notices" | "tasks";

export const BROKER_LEDE: Readonly<Record<InboxLede, string>> = {
  notices: "News for the team from the principal broker and HR.",
  tasks: "Things to finish: renewals, quotations, claims and documents.",
};

/** The subtitle to show: the broker's line for a broker company in
 * English, otherwise `shipped` untouched. */
export function inboxLede(kind: InboxLede, broker: boolean,
  lang: "en" | "ar", shipped: string): string {
  return broker && lang === "en" ? BROKER_LEDE[kind] : shipped;
}
