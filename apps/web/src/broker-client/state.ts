import type { DemoState, Role } from "../demo/state";
import type { AppInviteState } from "./source";

/**
 * App invites for the broker's clients (W15a), in the shared state
 * names of docs/briefs/BROKER-STATES.md: `not-sent` -> `sent` ->
 * `opened` -> `account-ready` -> `signed-in`; `expired` lets the
 * handler send again. The data set seeds where each client stands
 * (`book.appInvites`); this slice holds the steps taken in the demo on
 * top of that. Nothing is sent anywhere and no password is stored: the
 * demo records only that each step was taken, with who and the date.
 */
export type InviteState = AppInviteState;

/** Days an invite stays open before it needs sending again. */
export const INVITE_DAYS = 14;

export interface ClientInvite {
  clientId: string;
  /** The private-link token (broker-client/invite.ts). */
  token: string;
  /** ISO date: the demo's today when it was sent. */
  sentOn: string;
  sentBy: Role;
  /** How many times it was sent (a re-send is a new link). */
  sends: number;
  state: InviteState;
}

export interface BrokerClientSlice {
  /** The broker client signed in as (sign-in.ts "client:<id>"), else
   * null. The base sign-in reducer sets it; it is never kept with the
   * story (demo/persist.ts OMIT) and the route guard reads it. */
  clientId: string | null;
  /** The company contact signed in (corporate side), else null. Like
   * `clientId` it comes from the sign-in at load, never the story. */
  contactId: string | null;
  /** Client id to the invite sent from here. */
  brokerInvites: Record<string, ClientInvite>;
}

export const BROKER_CLIENT_INITIAL: BrokerClientSlice = {
  clientId: null, contactId: null, brokerInvites: {},
};

export type BrokerClientAction =
  | { type: "broker-invite-send"; clientId: string; token: string;
    on: string; by: Role }
  | { type: "broker-invite-open"; token: string }
  | { type: "broker-invite-ready"; token: string }
  | { type: "broker-invite-signed-in"; clientId: string };

/** The invite behind a token, or null (unknown or never sent). */
export function inviteByToken(s: Pick<BrokerClientSlice, "brokerInvites">,
  token: string): ClientInvite | null {
  return Object.values(s.brokerInvites).find((i) => i.token === token) ??
    null;
}

/**
 * The invite a viewer may use, or null. A signed-in client may open
 * only their OWN invite: the token is worked out from public inputs
 * (invite.ts), so another household's link must never sign them in as
 * someone else. Staff and signed-out visitors open any sent invite.
 */
export function inviteFor(s: Pick<BrokerClientSlice, "brokerInvites">,
  token: string, viewerClientId: string | null): ClientInvite | null {
  const found = inviteByToken(s, token);
  if (found === null) return null;
  return viewerClientId === null || found.clientId === viewerClientId
    ? found : null;
}

const addDays = (iso: string, days: number): string => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const t = Date.UTC(y, m - 1, d + days);
  return new Date(t).toISOString().slice(0, 10);
};

/** The invite's step today: a sent or opened invite goes `expired`
 * once its days have passed (an account already made does not). */
export function stateToday(inv: ClientInvite, today: string): InviteState {
  const open = inv.state === "sent" || inv.state === "opened";
  return open && today > addDays(inv.sentOn, INVITE_DAYS) ? "expired"
    : inv.state;
}

/** May the handler send (or send again) to this client today? A client
 * with no invite, or one whose invite expired. */
export const canSend = (baseline: InviteState,
  inv: ClientInvite | undefined, today: string): boolean =>
  inv === undefined ? baseline === "not-sent" || baseline === "expired"
    : stateToday(inv, today) === "expired";

const RANK: Record<InviteState, number> = { "not-sent": 0, sent: 1,
  opened: 2, "account-ready": 3, "signed-in": 4, expired: 0 };

function advance(s: DemoState, inv: ClientInvite | null,
  to: InviteState): DemoState {
  // A step only moves forward, and only for an invite that was sent.
  if (inv === null || RANK[inv.state] >= RANK[to]) return s;
  return { ...s, brokerInvites: { ...s.brokerInvites,
    [inv.clientId]: { ...inv, state: to } } };
}

export function reduceBrokerClient(s: DemoState,
  a: BrokerClientAction): DemoState {
  switch (a.type) {
    case "broker-invite-send": {
      const was = s.brokerInvites[a.clientId];
      // Sending again is for an expired invite only.
      if (was !== undefined && stateToday(was, a.on) !== "expired") {
        return s;
      }
      return { ...s, brokerInvites: { ...s.brokerInvites,
        [a.clientId]: { clientId: a.clientId, token: a.token,
          sentOn: a.on, sentBy: a.by, sends: (was?.sends ?? 0) + 1,
          state: "sent" } } };
    }
    case "broker-invite-open":
      return advance(s, inviteByToken(s, a.token), "opened");
    case "broker-invite-ready":
      return advance(s, inviteByToken(s, a.token), "account-ready");
    case "broker-invite-signed-in":
      return advance(s, s.brokerInvites[a.clientId] ?? null, "signed-in");
  }
}
