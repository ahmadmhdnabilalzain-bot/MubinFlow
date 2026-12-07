// Arabic is parked by the owner (broker edition): the `ar` label is the
// English text until a native review writes it.
import type { Area, AreaRoute } from "../nav/types";

/**
 * Broker commission: what the broker earns from insurers and owes its
 * producers. The principal broker (General manager seat) and the back
 * office (finance officer and accountant seats, granted in
 * nav/seats.ts) open it; nobody else does, and the IT manager sees no
 * pay. The module is on for the broker sector only.
 */
const GM = ["gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "broker-commissions", rest });
const label = (en: string) => ({ en, ar: en });

export const AREAS: readonly Area[] = [
  { id: "broker-commission.overview", section: "pay", group: "changes",
    label: label("Commission from insurers"), status: "live",
    archetype: "RP", roles: GM, route: at("overview"),
    keywords: "broker commission insurer expected received statement " +
      "difference reconcile" },
  { id: "broker-commission.statements", section: "pay", group: "changes",
    label: label("Insurer statements"), status: "live", archetype: "LF",
    roles: GM, route: at("statements"),
    keywords: "insurer statement october reconcile wrong rate missing " +
      "policy clawback cancellation sign off" },
  { id: "broker-commission.splits", section: "pay", group: "changes",
    label: label("Producer commission"), status: "live", archetype: "RP",
    roles: GM, route: at("splits"),
    keywords: "producer split share agency handler statement commission" },
  { id: "broker-commission.expected", section: "reports", group: "pay",
    label: label("Expected commission"), status: "live", archetype: "LF",
    roles: GM, route: at("expected"),
    blurb: "What each insurer owes the broker on every policy, and what " +
      "its statement paid.",
    keywords: "expected commission policy premium rate insurer" },
  { id: "broker-commission.vat", section: "reports", group: "pay",
    label: label("Brokerage income and VAT"), status: "live",
    archetype: "RP", roles: GM, route: at("vat"),
    blurb: "Commission and fees earned this month, the 5% VAT on them " +
      "and the broker's invoices to insurers.",
    keywords: "vat 5% brokerage income invoice insurer fees commission " +
      "journal chart of accounts" },
];
