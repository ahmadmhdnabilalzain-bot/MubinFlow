import type { DemoState } from "../demo/state";
import { baseStaff } from "../broker-book/assign";
import { BOOK_INITIAL, staffingOf } from "../broker-book/state";
import { SLOT_EMP } from "../broker-book/staff";
import { brokerBook } from "../broker-clients/source";
import { oppPort, withOppState } from "../kernel/opp-port";
import type { BrokerCommsAction } from "./state";

/**
 * A message a client wrote in the app (module `broker-comms`): it is
 * kept with the broker's own sends, so the staff timeline and the staff
 * Messages list read one record, and the client's account handler gets
 * a task. Nothing leaves the app.
 */
type Receive = Extract<BrokerCommsAction, { type: "broker-comms-receive" }>;

/** Who owns the follow-up: the client's account handler, or the sales
 * team manager when the client has none. The sales team manager sees
 * every task; a salesperson only those of their own book. */
export function ownerOf(s: DemoState, clientId: string): string {
  const slot = staffingOf(s.brokerBook ?? BOOK_INITIAL.brokerBook,
    baseStaff).clientStaff(clientId).handler;
  return SLOT_EMP[slot ?? "SM-01"];
}

/** The task day: the day after the message. */
const nextDay = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number) as
    [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

const SNIPPET = 80;

/** The first words of a message, for a task title. */
export const snippetOf = (body: string): string => {
  const one = body.replace(/\s+/g, " ").trim();
  return one.length <= SNIPPET ? one : `${one.slice(0, SNIPPET - 1)}…`;
};

function withTask(s: DemoState, a: Receive): DemoState {
  const client = brokerBook().clients.find((c) => c.id === a.clientId);
  const port = oppPort();
  if (client === undefined || port?.addTask === undefined) return s;
  const owner = ownerOf(s, a.clientId);
  const desk: DemoState = { ...s, role: "manager", seatGrants: [],
    readOnly: false, clientId: null };
  const out = withOppState(desk, () => port.addTask?.({
    company: { name: client.name, city: client.emirate },
    subject: `Reply to ${a.from}: ${client.name}`,
    note: `Written in the client app: "${snippetOf(a.body)}". ` +
      "Open Client 360, Client messages.",
    due: nextDay(a.at), owner, by: owner, on: a.at.slice(0, 10) }) ?? false);
  return out.value ? { ...s, ...port.takeState(out.state) } as DemoState
    : s;
}

export function receive(s: DemoState, a: Receive): DemoState {
  const body = a.body.trim();
  if (body === "") return s;
  const id = `bc-${String(s.brokerSent.length + 1).padStart(4, "0")}`;
  const kept: DemoState = { ...s, brokerSent: [...s.brokerSent, {
    id, clientId: a.clientId, channel: "whatsapp", at: a.at, by: s.role,
    template: "free", body, consent: false, recorded: false,
    direction: "in", from: a.from }] };
  return withTask(kept, { ...a, body });
}
