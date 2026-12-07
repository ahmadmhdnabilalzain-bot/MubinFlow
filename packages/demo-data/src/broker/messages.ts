import { seededRng, type Rng } from "../rng";
import { addDays, diffDays } from "./dates";
import type {
  BrokerClient, BrokerMessage, Channel, ConsentRecord, Policy, Quote,
  Opportunity,
} from "./types";
import { BROKER_TODAY, IN_FORCE } from "./types";
import { pad, pick, pickWeighted, SEED } from "./util";

/** Calls, SMS, email and WhatsApp chats per client. */

const TOPICS: readonly (readonly [string, string])[] = [
  ["Policy documents", "Your policy documents are ready; I have sent them."],
  ["Payment reminder", "A reminder that your premium is due soon."],
  ["Claim update", "There is an update on your claim; please call me."],
  ["Quote request", "Thank you for your request; I am preparing options."],
  ["Welcome", "Welcome; I am your account handler for any question."],
  ["Details check", "Could you confirm your phone number and email?"],
  ["Renewal chat", "Your cover renews soon; shall we review the options?"],
];
const REPLIES = ["Thank you.", "Okay, please send it.", "I will pay today.",
  "Can you call me tomorrow?", "Received, thanks."];

const consentAt = (cs: readonly ConsentRecord[], clientId: string,
  at: string): boolean => {
  const mine = cs.filter((c) => c.clientId === clientId
    && c.purpose === "call_recording" && c.at <= at)
    .sort((a, b) => (a.at < b.at ? -1 : 1));
  return mine.length ? mine[mine.length - 1]!.granted : false;
};

export interface MessageInput {
  clients: readonly BrokerClient[];
  consents: readonly ConsentRecord[];
  policies: readonly Policy[];
  opportunities: readonly Opportunity[];
  quotes: readonly Quote[];
}

export function buildMessages(inp: MessageInput): BrokerMessage[] {
  const rng = seededRng(SEED.messages);
  const out: BrokerMessage[] = [];
  const add = (m: Omit<BrokerMessage, "id">): void => {
    out.push({ id: `msg-${pad(out.length + 1, 4)}`, ...m });
  };
  // Today's chats are stamped before the demo clock (BROKER_NOW, 10:00).
  const clock = (rng: Rng, day: string): string =>
    `${day}T${pad(rng.int(8, day >= BROKER_TODAY ? 9 : 19), 2)}:${pad(
      rng.int(0, 59), 2)}`;

  for (const c of inp.clients) {
    const count = rng.int(2, 7);
    for (let k = 0; k < count; k++) {
      const channel: Channel = rng.int(1, 100) <= 55
        ? c.preferredChannel
        : pickWeighted(rng, [["call", 30], ["whatsapp", 30],
          ["email", 25], ["sms", 15]] as const);
      const floor = c.clientSince > addDays(BROKER_TODAY, -120)
        ? c.clientSince : addDays(BROKER_TODAY, -120);
      const span = Math.max(0, diffDays(floor, BROKER_TODAY));
      const day = addDays(floor, rng.int(0, span));
      const at = clock(rng, day);
      const [subject, body] = pick(rng, TOPICS);
      const outbound = rng.int(1, 100) <= 70;
      if (channel === "call") {
        const consent = consentAt(inp.consents, c.id, at);
        add({ clientId: c.id, channel, direction: outbound ? "out" : "in",
          at, staff: c.handler, body: `Call: ${subject.toLowerCase()}`,
          durationSec: rng.int(30, 900), recordingConsent: consent,
          recorded: consent && rng.int(1, 100) <= 85 });
      } else {
        add({ clientId: c.id, channel,
          direction: outbound ? "out" : "in", at, staff: c.handler,
          ...(channel === "email" ? { subject } : {}),
          body: outbound ? body : pick(rng, REPLIES) });
      }
    }
  }

  // Quotes shared (and accepted) in the client's chat or by email.
  for (const q of inp.quotes) {
    const opp = inp.opportunities.find((o) => o.id === q.opportunityId)!;
    const c = opp.clientId
      ? inp.clients.find((x) => x.id === opp.clientId) : undefined;
    if (!c || !q.sharedAt) continue;
    add({ clientId: c.id, channel: q.sharedVia ?? "whatsapp",
      direction: "out", at: q.sharedAt, staff: opp.owner,
      ...(q.sharedVia === "email" ? { subject: `Quotation ${q.id}` } : {}),
      body: `Quotation ${q.id} v${q.version}: three options, valid to ${
        q.validUntil}.`, quoteId: q.id, event: "quote_shared" });
    if (q.acceptedAt) {
      add({ clientId: c.id, channel: q.acceptedVia ?? "whatsapp",
        direction: "in", at: q.acceptedAt, staff: opp.owner,
        body: "I accept the recommended option. Please go ahead.",
        quoteId: q.id, event: "quote_accepted" });
    }
  }

  // Renewal reminders already sent at 45, 30 and 15 days.
  for (const p of inp.policies) {
    if (!IN_FORCE.includes(p.status)) continue;
    const left = diffDays(BROKER_TODAY, p.end);
    const c = inp.clients.find((x) => x.id === p.clientId)!;
    for (const d of [45, 30, 15]) {
      if (left > d || left < 0) continue;
      const channel: Channel = d === 15 ? "sms" : c.preferredChannel === "call"
        ? "email" : c.preferredChannel;
      add({ clientId: c.id, channel, direction: "out",
        at: clock(rng, addDays(p.end, -d)), staff: c.handler,
        ...(channel === "email" ? { subject: `Renewal of ${p.policyNo}` }
          : {}), body: `Your policy ${p.policyNo} ends in ${d} days.`,
        event: "renewal_reminder" });
    }
  }
  out.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return out.map((m, i) => ({ ...m, id: `msg-${pad(i + 1, 4)}` }));
}
