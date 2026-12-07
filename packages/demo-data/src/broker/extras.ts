import { addDays, diffDays } from "./dates";
import type {
  AppInvite, AppInviteState, BrokerClient, Channel, Policy,
  PremiumInvoice, RenewalRecord,
} from "./types";
import { BROKER_TODAY } from "./types";
import { pad } from "./util";

/** Renewal state per renewal-due or lapsed policy (BROKER-STATES.md). */
export function buildRenewals(policies: readonly Policy[])
  : RenewalRecord[] {
  const due = policies.filter((p) => p.status === "renewal-due")
    .sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1
      : a.id < b.id ? -1 : 1));
  const out: RenewalRecord[] = due.map((p, i) => {
    const left = diffDays(BROKER_TODAY, p.end);
    const base: RenewalRecord["state"] = left <= 15 ? "reminder-15"
      : left <= 30 ? "reminder-30" : "reminder-45";
    const quotedOn = addDays(BROKER_TODAY, -(i % 4 + 1));
    if (i % 17 === 5) return { policyId: p.id, state: "paid", quotedOn };
    if (i % 11 === 2) return { policyId: p.id, state: "accepted", quotedOn };
    if (i % 5 === 4) {
      return { policyId: p.id, state: "renewal-quoted", quotedOn };
    }
    return { policyId: p.id, state: base };
  });
  for (const p of policies.filter((x) => x.status === "lapsed")) {
    out.push({ policyId: p.id, state: "lapsed" });
  }
  return out;
}

const CYCLE: readonly AppInviteState[] = ["signed-in", "signed-in",
  "account-ready", "opened", "sent", "sent", "expired", "not-sent",
  "signed-in", "opened"];
const VIA: readonly Channel[] = ["whatsapp", "email", "sms"];

/** App invites for clients who have paid a premium (30 of them). */
export function buildAppInvites(clients: readonly BrokerClient[],
  invoices: readonly PremiumInvoice[]): AppInvite[] {
  const paid = new Set(invoices.filter((i) => i.kind === "premium"
    && i.status === "paid").map((i) => i.clientId));
  return clients.filter((c) => paid.has(c.id)).slice(0, 30)
    .map((c, i) => {
      const state = CYCLE[i % CYCLE.length]!;
      return { id: `inv-app-${pad(i + 1, 3)}`, clientId: c.id, state,
        ...(state === "not-sent" ? {} : {
          sentOn: addDays(BROKER_TODAY, -(5 + (i * 7) % 55)),
          sentVia: VIA[i % 3]! }) };
    });
}
