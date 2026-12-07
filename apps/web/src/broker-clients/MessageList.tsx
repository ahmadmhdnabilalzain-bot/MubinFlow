import { whenWords } from "../broker-links/text";
import { useLocale } from "../i18n/LocaleProvider";
import { Timeline, type KitTone } from "../ui/kit";
import { Clock, Mail, MessageCircleQuestion } from "../ui/kit/icons";
import type { BrokerMessage } from "./source";
import { useWords } from "./words";

const ICON = { call: Clock, sms: Mail, email: Mail,
  whatsapp: MessageCircleQuestion } as const;

/** One line of what a message is: its subject, else its start. */
const lineOf = (m: BrokerMessage): string => {
  const text = m.subject ?? m.body;
  return text.length > 110 ? `${text.slice(0, 107)}...` : text;
};

type Say = ReturnType<typeof useWords>;

/** A call's length and consent, in words; "" for any other channel. */
const callWord = (m: BrokerMessage, say: Say): string => {
  if (m.durationSec === undefined) return "";
  const duration = say("tl.duration", { m: Math.floor(m.durationSec / 60),
    s: m.durationSec % 60 });
  const consent = m.recordingConsent === true
    ? (m.recorded === true ? say("tl.recorded") : say("tl.consent"))
    : say("tl.noConsent");
  return `, ${duration}${consent}`;
};

/** The message timeline: channel, direction, time and a one-line summary
 * (the fuller timeline belongs to the communications module). */
export function MessageList(p: { messages: readonly BrokerMessage[] }) {
  const say = useWords();
  const { lang } = useLocale();
  return (
    <Timeline dense label={say("sec.messages")} items={p.messages.map((m) => ({
      id: m.id, date: whenWords(m.at, lang), icon: ICON[m.channel],
      tone: (m.direction === "in" ? "info" : "neutral") as KitTone,
      title: `${say(`tl.${m.channel}`)} ${say(m.direction === "in"
        ? "tl.in" : "tl.out")}${callWord(m, say)}`,
      body: lineOf(m), informational: true }))} />
  );
}
