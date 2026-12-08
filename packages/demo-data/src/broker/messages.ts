import { seededRng, type Rng } from "../rng";
import { addDays, diffDays } from "./dates";
import type {
  BrokerClient, BrokerMessage, Channel, ConsentRecord, Policy, Quote,
  Opportunity,
} from "./types";
import { BROKER_TODAY, IN_FORCE } from "./types";
import { pad, pickWeighted, SEED } from "./util";

/** Calls, SMS, email and WhatsApp chats per client. */

/**
 * One believable story per client, told in order: the welcome (once),
 * the client asks for the policy papers, the handler sends them, the
 * client thanks, the premium reminder, the client says when they will
 * pay, the details check. Each step says who speaks, the email subject,
 * the text for a chat or email and the summary of a call. The random
 * draws below still choose WHEN and HOW (channel); the story chooses
 * WHAT is said, so a reply always answers what came before it.
 */
interface Step { dir: "in" | "out"; subject: string; text: string;
  call: string }
/** After the story: a long thread goes on with questions the app can
 * answer, each asked once; only a very long one starts over. */
const ASK = (q: string, a: string): Step[] => [
  { dir: "in", subject: "A question", text: q, call: `You asked: ${q}` },
  { dir: "out", subject: "Your answer", text: a, call: `Your handler `
    + `answered: ${a}` }];
const AFTER: readonly Step[] = [
  ...ASK("Thank you, that is all I need.", "You are welcome. Message me "
    + "here whenever you need me."),
  ...ASK("Where are my policy papers?", "They are on your Documents "
    + "page, under certificates and schedules."),
  ...ASK("Where is the nearest garage or hospital?", "Open My cover and "
    + "go to My network. It lists sample places."),
  ...ASK("How do I start a claim?", "Open Claims and press Start a "
    + "claim. I take it from there."),
  ...ASK("Can I pay by card?", "Yes. Open Payments and choose card, "
    + "wallet or instalments (Demo)."),
  ...ASK("Is my phone number on file right?", "Please check it under "
    + "Profile and tell me if it needs a change."),
];
const story = (policyNo: string | undefined): readonly Step[] => [
  { dir: "out", subject: "Welcome",
    text: "Welcome to Sahra Demo Insurance Brokers. I am your account "
      + "handler. Message me here for any question about your cover.",
    call: "Welcome call: introduced your account handler." },
  { dir: "in", subject: "Policy documents",
    text: "Thank you. Could you send me my policy documents?",
    call: "You asked for your policy documents." },
  { dir: "out", subject: "Policy documents",
    text: "Your policy documents are ready. I have sent them to you.",
    call: "Told you your policy documents were sent." },
  { dir: "in", subject: "Thank you",
    text: "Received, thank you.", call: "You confirmed the documents "
      + "arrived." },
  { dir: "out", subject: "Payment reminder",
    text: `A reminder that the premium for ${policyNo === undefined
      ? "your policy" : `policy ${policyNo}`} is due soon.`,
    call: "Reminded you that your premium is due soon." },
  { dir: "in", subject: "Payment",
    text: "I will pay this week.", call: "You said you will pay this "
      + "week." },
  { dir: "out", subject: "Details check",
    text: "Could you confirm your phone number and email so your file "
      + "stays up to date?", call: "Asked you to confirm your contact "
      + "details." },
];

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
      rng.int(0, 6); // a draw kept so the dates and channels stay put
      const outbound = rng.int(1, 100) <= 70;
      if (channel === "call") {
        const consent = consentAt(inp.consents, c.id, at);
        add({ clientId: c.id, channel, direction: outbound ? "out" : "in",
          at, staff: c.handler, body: "",
          durationSec: rng.int(30, 900), recordingConsent: consent,
          recorded: consent && rng.int(1, 100) <= 85 });
      } else {
        if (!outbound) rng.int(0, 4);
        add({ clientId: c.id, channel,
          direction: outbound ? "out" : "in", at, staff: c.handler,
          body: "" });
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
  return tell(out, inp.clients, inp.policies).map((m, i) =>
    ({ ...m, id: `msg-${pad(i + 1, 4)}` }));
}

/** Gives each client's chat messages (not the quotation or renewal
 * ones, which already say something exact) their place in the story.
 * Direction, subject and text follow the step; the time, the channel
 * and a call's length and consent stay as drawn. */
function tell(msgs: readonly Omit<BrokerMessage, "id">[],
  clients: readonly BrokerClient[], policies: readonly Policy[])
  : Omit<BrokerMessage, "id">[] {
  const seen = new Map<string, number>();
  // A household reads one thread, so it tells one story.
  const homeOf = (id: string): string =>
    clients.find((c) => c.id === id)?.householdId ?? id;
  return msgs.map((m) => {
    if (m.event !== undefined) return m;
    const home = homeOf(m.clientId);
    const k = seen.get(home) ?? 0;
    seen.set(home, k + 1);
    const pol = policies.find((x) => homeOf(x.clientId) === home
      && IN_FORCE.includes(x.status));
    const steps = story(pol?.policyNo);
    const step = steps[k] ?? AFTER[(k - steps.length) % AFTER.length]!;
    const { subject: _drop, ...rest } = m;
    return { ...rest, direction: step.dir,
      ...(m.channel === "email" ? { subject: step.subject } : {}),
      body: m.channel === "call" ? step.call : step.text };
  });
}
