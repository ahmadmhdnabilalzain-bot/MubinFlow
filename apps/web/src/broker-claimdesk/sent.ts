/* What a send from the desk does to the claim itself. The desk writes
   the claim's new status (BROKER-STATES.md: motor "sent-to-insurer",
   medical "sent-to-tpa") beside its dispatch, and the claim's own pages
   (motor list, medical list) read it back here, so every page agrees.
   Pure: no clock and no store. */
import type { Claim, ClaimKind, ClaimState } from "./source";
import type { SentStatus } from "./state";

/** The status a claim takes when the desk sends it. */
export const sentStatusOf = (kind: ClaimKind): ClaimState =>
  kind === "motor" ? "sent-to-insurer" : "sent-to-tpa";

/** The claims with the sent status written in, and its step added to
 * the history (once, with the time of the send). A claim that has
 * already moved past the send (its own status is further on) is left
 * as it is. */
export function withSent(claims: readonly Claim[],
  sent: Readonly<Record<string, SentStatus>>): Claim[] {
  return claims.map((c) => {
    const e = sent[c.id];
    if (e === undefined || c.status === e.status) return c;
    if (!["submitted", "received", "documents-complete"]
      .includes(c.status)) return c;
    return { ...c, status: e.status, history: [...c.history, {
      status: e.status, at: e.at, by: c.handler,
      note: "Sent from the claims desk (simulated)." }] };
  });
}
