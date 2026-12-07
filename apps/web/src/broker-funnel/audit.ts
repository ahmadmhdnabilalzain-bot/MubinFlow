import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { FunnelAction } from "./state";

/**
 * Audit lines for the public journey: that a quote was begun, saved or
 * paid, by the visitor ("Online quote"). Never a phone number, an email
 * address, a plate or a chassis number.
 */
export function funnelAudit(a: FunnelAction, c: AuditCtx):
  AuditAddition | null {
  if (a.type !== "funnel-put") return null;
  const j = a.journey;
  const was = c.s.brokerFunnel.journeys[j.id];
  const sub = { kind: "broker-online-quote", id: j.id,
    label: `Online quote ${j.id}` };
  if (j.status === "paid" && was?.status !== "paid") {
    return c.make("pay.broker-funnel-paid", "pay", sub,
      `${j.about.name} paid for a motor policy online (Demo: nothing ` +
      "was charged).");
  }
  if (j.status === "saved" && was?.status !== "saved") {
    return c.make("pay.broker-funnel-saved", "pay", sub,
      `${j.about.name} saved an online motor quote without paying.`);
  }
  return was === undefined ? c.make("pay.broker-funnel-started", "pay", sub,
    `${j.about.name} began an online motor quote.`) : null;
}
