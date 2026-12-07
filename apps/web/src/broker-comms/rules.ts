import type { Channel } from "./source";
import type { ConsentSnapshot } from "../broker-compliance/store";
import type { StoredPurpose } from "../broker-compliance/model";

/**
 * What a withdrawn consent stops on the messages page (W5, W11). Pure:
 * the page passes in the consent in force (one store, read through
 * `consentSnapshot`) and gets back a yes, or a plain reason.
 *  - Marketing withdrawn: no marketing content on any channel. Service
 *    messages (a renewal reminder, a claim update) still go.
 *  - A channel's consent withdrawn: nothing goes on that channel.
 *  - Call recording withdrawn or never asked: a call is not recorded.
 */
export type MessageKind = "service" | "marketing";

export const CHANNEL_PURPOSE: Record<Channel, StoredPurpose | null> = {
  whatsapp: "channel_whatsapp", sms: "channel_sms",
  email: "channel_email", call: null,
};

export type Verdict =
  | { ok: true }
  | { ok: false; why: "channel" | "marketing"; since: string };

const day = (at: string | null): string => (at ?? "").slice(0, 10);

/** The reason a channel is closed for this client, or null. */
export function channelBlock(snap: ConsentSnapshot, channel: Channel)
  : Verdict {
  const p = CHANNEL_PURPOSE[channel];
  if (p === null || snap[p].status !== "withdrawn") return { ok: true };
  return { ok: false, why: "channel", since: day(snap[p].at) };
}

/** Whether this kind of message may go on this channel now. */
export function sendVerdict(snap: ConsentSnapshot, channel: Channel,
  kind: MessageKind): Verdict {
  const ch = channelBlock(snap, channel);
  if (!ch.ok) return ch;
  if (kind === "marketing" && snap.marketing.status === "withdrawn") {
    return { ok: false, why: "marketing", since: day(snap.marketing.at) };
  }
  return { ok: true };
}

export type RecordingState = "on" | "withdrawn" | "none";

/** A call may be recorded only while recording consent is given. */
export function recordingState(snap: ConsentSnapshot): RecordingState {
  const st = snap.call_recording.status;
  return st === "given" ? "on" : st;
}
