import { minuteAt } from "./clock";
import type { Article, Message, MessageKind, Queue, SlaPolicy,
  Ticket } from "./model";

/**
 * Builders shared by the bank's service-desk seed (seed.ts) and the
 * broker's (seed-broker.ts). Plain functions and the demo days; no data.
 */
export const L = (en: string, ar: string) => ({ en, ar });
export const at = (day: string, hh: number, mm = 0): number =>
  minuteAt(day, hh, mm);

export const TARGETS = (a: [number, number], b: [number, number],
  c: [number, number], d: [number, number]): SlaPolicy["targets"] => ({
  urgent: { firstMin: a[0], resolveMin: a[1] },
  high: { firstMin: b[0], resolveMin: b[1] },
  normal: { firstMin: c[0], resolveMin: c[1] },
  low: { firstMin: d[0], resolveMin: d[1] } });

export const queue = (n: number, kind: Queue["kind"],
  name: Queue["name"],
  members: string[], auto: Queue["auto"], policyId: string,
  keywords: string[]): Queue => ({ id: `q-s${String(n)}`, name, kind,
  members, lead: members[0]!, auto, policyId, keywords, last: "" });

export const D0 = "2026-10-27";
export const D1 = "2026-10-26";
export const D2 = "2026-10-23";
export const D3 = "2026-10-21";

export type Over = Partial<Ticket> & { n: number; subject: string;
  body: string;
  queueId: string; at: number };

export const ticket = (o: Over): Ticket => {
  const { n, ...rest } = o;
  return { id: `tk-s${String(n)}`, ref: `HD-${String(n).padStart(4, "0")}`,
    channel: "email", kind: "customer", priority: "normal", status: "open",
    category: "", requesterName: "", requesterEmail: "", customerRef: "",
    employeeId: null, assignee: null, createdAt: o.at,
    firstResponseAt: null, resolvedAt: null, closedAt: null, pauses: [],
    autoLevel: 0, escalatedTo: null, escalationReason: "", survey: null,
    taskId: null, visitId: null, relatedTo: null, routedBy: "default|default",
    ...rest };
};

export const survey = (askedAt: number, score: number | null,
  comment: string,
  by: string) => ({ askedAt, score, comment,
  answeredAt: score === null ? null : askedAt + 600, by });

export const message = (t: number, kind: MessageKind, by: string,
  when: number,
  text: string, key = "", arg = ""): Message => ({
  id: "", ticketId: `tk-s${String(t)}`, kind, by, at: when, text, key, arg,
  cannedId: null });

export const ART = (n: number, en: string, ar: string, enBody: string,
  arBody: string, tags: string[], audience: Article["audience"],
  helpful: number, notHelpful: number, views: number): Article => ({
  id: `art-s${String(n)}`, title: L(en, ar), body: L(enBody, arBody), tags,
  audience, published: true, views, helpful, notHelpful,
  updatedOn: "2026-10-12" });

