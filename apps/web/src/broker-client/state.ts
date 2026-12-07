import type { DemoState, Role } from "../demo/state";

/**
 * App invites for the broker's clients (W15a). One slice in the demo
 * store: the broker presses "Send app invite" on a paid client, the
 * client opens the (simulated) link and sets up sign-in. Nothing is
 * sent anywhere and no password is ever stored: the demo records only
 * that the steps were taken, with who and the demo's date.
 */
export type InviteStatus = "sent" | "opened" | "set-up";

export interface ClientInvite {
  clientId: string;
  /** The private-link token (broker-client/invite.ts). */
  token: string;
  /** ISO date: the demo's today. */
  sentOn: string;
  sentBy: Role;
  status: InviteStatus;
}

export interface BrokerClientSlice {
  /** The broker client signed in as (sign-in.ts "client:<id>"), else
   * null. The base sign-in reducer sets it; it is never kept with the
   * story (demo/persist.ts OMIT) and the route guard reads it. */
  clientId: string | null;
  /** Client id to the invite sent to them. */
  brokerInvites: Record<string, ClientInvite>;
}

export const BROKER_CLIENT_INITIAL: BrokerClientSlice = {
  clientId: null, brokerInvites: {},
};

export type BrokerClientAction =
  | { type: "broker-invite-send"; clientId: string; token: string;
    on: string; by: Role }
  | { type: "broker-invite-open"; token: string }
  | { type: "broker-invite-setup"; token: string };

/** The invite behind a token, or null (unknown or never sent). */
export function inviteByToken(s: BrokerClientSlice, token: string)
  : ClientInvite | null {
  return Object.values(s.brokerInvites).find((i) => i.token === token) ??
    null;
}

const RANK: Record<InviteStatus, number> = { sent: 0, opened: 1,
  "set-up": 2 };

function advance(s: DemoState, token: string, to: InviteStatus): DemoState {
  const inv = inviteByToken(s, token);
  // A step only moves forward, and only for an invite that was sent.
  if (inv === null || RANK[inv.status] >= RANK[to]) return s;
  return { ...s, brokerInvites: { ...s.brokerInvites,
    [inv.clientId]: { ...inv, status: to } } };
}

export function reduceBrokerClient(s: DemoState,
  a: BrokerClientAction): DemoState {
  switch (a.type) {
    case "broker-invite-send": {
      const was = s.brokerInvites[a.clientId];
      // One live invite per client: sending again changes nothing.
      if (was !== undefined) return s;
      return { ...s, brokerInvites: { ...s.brokerInvites,
        [a.clientId]: { clientId: a.clientId, token: a.token,
          sentOn: a.on, sentBy: a.by, status: "sent" } } };
    }
    case "broker-invite-open": return advance(s, a.token, "opened");
    case "broker-invite-setup": return advance(s, a.token, "set-up");
  }
}
