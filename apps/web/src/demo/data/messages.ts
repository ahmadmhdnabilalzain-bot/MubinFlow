import {
  audienceOf,
  chatDayText,
  chatSeed,
  inAudience,
  MESSAGES_NOW,
  MESSAGES_PRIVACY,
  presenceOf,
  type DemoCompany,
} from "@payroll/demo-data";
import { isBrokerNow } from "./by-workforce";
import { brokerChat } from "./messages-broker";
import type { MessagesData } from "./messages-types";

/** The view of the seeded messages. Imported only by adapter.ts. */
export function adaptMessages(c: DemoCompany): MessagesData {
  const seed = chatSeed(c);
  // The tenant (so the workforce) is chosen after load: pick on read.
  let broker: ReturnType<typeof chatSeed> | undefined;
  const presence = new Map(c.employees.map((e) =>
    [e.id, presenceOf(c, e.id)]));
  return { now: MESSAGES_NOW, privacy: MESSAGES_PRIVACY,
    seed: () => isBrokerNow() ? (broker ??= brokerChat(seed)) : seed,
    presence: (id) => presence.get(id) ?? null,
    inAudience: (a, id) => inAudience(c, a, id),
    audienceOf: (a) => audienceOf(c, a), dayText: chatDayText };
}
