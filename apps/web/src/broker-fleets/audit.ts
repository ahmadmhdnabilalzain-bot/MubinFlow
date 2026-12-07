import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerFleetAction } from "./state";

/**
 * The trail lines for a fleet renewal started or undone (W8). Append
 * only, like every trail line: an undo is its own line. Never an amount
 * or a client's name; the subject is the fleet's key.
 */
export function brokerFleetAudit(a: BrokerFleetAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = (id: string) => ({ kind: "broker-fleet", id,
    label: "Fleet renewal" });
  if (a.type === "broker-fleet-renew") {
    return c.make("people.broker-fleet-renewal-started", "people",
      subject(a.renewal.groupKey), `${c.who} started the renewal of ` +
      `a fleet of ${a.renewal.vehicleCount} vehicles in one step.`);
  }
  if (a.type === "broker-fleet-renew-undo") {
    return c.make("people.broker-fleet-renewal-undone", "people",
      subject(a.groupKey), `${c.who} took back a fleet renewal.`);
  }
  const e = "id" in a
    ? c.s.brokerFleetEndorsements.find((x) => x.id === a.id) : undefined;
  if (a.type === "broker-fleet-endorse") {
    const add = a.endorsement.kind === "add";
    return c.make("people.broker-fleet-endorsement-raised", "people",
      subject(a.endorsement.groupKey), `${c.who} recorded an ` +
      `endorsement to ${add ? "add" : "remove"} a vehicle ` +
      `${add ? "to" : "from"} a fleet.`);
  }
  if (a.type === "broker-fleet-advance") {
    return c.make("people.broker-fleet-endorsement-advanced", "people",
      subject(e?.groupKey ?? ""), `${c.who} moved a fleet endorsement ` +
      `to "${a.to}".`);
  }
  if (a.type === "broker-fleet-endorse-undo") {
    return c.make("people.broker-fleet-endorsement-undone", "people",
      subject(e?.groupKey ?? ""), `${c.who} took back a fleet ` +
      "endorsement.");
  }
  return null;
}
