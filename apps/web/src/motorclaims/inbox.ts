/* Inbox matching of insurer replies to open claims.

   Pattern: an open claim reference matches when it appears as a whole
   token, ignoring case. Letters, digits and hyphen are token
   characters, so "CLM-1" does not match inside "CLM-10". The subject
   is searched first, then the body. If one place holds more than one
   different open reference, the reply stays unmatched ("several"). */
import type { InboxMessage } from "./types";

export type MatchResult =
  | { matched: true; ref: string; where: "subject" | "body" }
  | { matched: false; reason: "none" | "several" };

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function refsIn(text: string, refs: readonly string[]): string[] {
  return refs.filter((r) => r.trim() !== "" && new RegExp(
    `(?<![A-Za-z0-9-])${escape(r.trim())}(?![A-Za-z0-9-])`, "i",
  ).test(text));
}

export function matchReply(
  message: InboxMessage,
  openClaimRefs: readonly string[],
): MatchResult {
  const places = [
    ["subject", message.subject], ["body", message.body],
  ] as const;
  for (const [where, text] of places) {
    const found = [...new Set(refsIn(text, openClaimRefs))];
    if (found.length === 1 && found[0] !== undefined) {
      return { matched: true, ref: found[0], where };
    }
    if (found.length > 1) return { matched: false, reason: "several" };
  }
  return { matched: false, reason: "none" };
}
