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

const callWord = (m: BrokerMessage): string => {
  if (m.durationSec === undefined) return "";
  const mins = Math.floor(m.durationSec / 60);
  const rec = m.recordingConsent === true
    ? (m.recorded === true ? ", recorded with consent" : ", consent given")
    : ", no recording consent";
  return ` ${mins} min ${m.durationSec % 60} s${rec}`;
};

/** The message timeline: channel, direction, time and a one-line summary
 * (the fuller timeline belongs to the communications module). */
export function MessageList(p: { messages: readonly BrokerMessage[] }) {
  const say = useWords();
  return (
    <Timeline dense label={say("sec.messages")} items={p.messages.map((m) => ({
      id: m.id, date: m.at.replace("T", " "), icon: ICON[m.channel],
      tone: (m.direction === "in" ? "info" : "neutral") as KitTone,
      title: `${m.channel} ${m.direction === "in" ? "from client"
        : "to client"}${callWord(m)}`,
      body: lineOf(m), informational: true }))} />
  );
}
