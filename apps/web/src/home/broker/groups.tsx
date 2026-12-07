import type { ReactNode } from "react";
import { ALL_AREAS } from "../../nav/areas";
import { hrefOf } from "../../demo/route";
import type { Fils } from "@payroll/engine";
import type { KitTone } from "../../ui/kit";
import {
  type LucideIcon, AlarmClock, Banknote, Briefcase, CalendarCheck,
  CircleAlert, CreditCard, FileText, Inbox, MessageCircleQuestion,
  ShieldCheck, Users, Wallet,
} from "../../ui/kit/icons";
import { Money } from "../../ui/Money";
import type { Facts } from "./facts";
import { N, STAGE_WORD, W } from "./words";

/** One figure on a Home: its words, the page it opens (an area id, so
 * a seat that may not open the page never sees the tile) and its icon. */
export interface BrokerTile {
  id: string;
  label: string;
  value: ReactNode;
  sub: ReactNode;
  area: string;
  icon: LucideIcon;
  tone?: KitTone;
}

export interface BrokerGroup {
  id: string;
  title: string;
  tiles: BrokerTile[];
}

export type BrokerSeat = "gm" | "manager" | "handler" | "back-office";

/** The page of an area, from the registry: a tile never carries its
 * own address, so it cannot go stale when a page moves. */
export function areaHref(id: string): string | null {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined || typeof a.route === "function") return null;
  return hrefOf(a.route.section, ...(a.route.rest ?? []));
}

const alert = (n: number): KitTone => (n > 0 ? "attention" : "positive");
const money = (v: Fils) => <Money value={v} size="lg" />;

function renewal(f: Facts, days: 15 | 30 | 45, mine = false): BrokerTile {
  const w = mine ? f.windowsMine : f.windows;
  const n = w[`d${days}` as "d15"];
  return { id: `renew-${days}`, label: `In ${days} days`, value: n,
    sub: `In-force policies ending within ${days} days`,
    area: "broker-renewals.list", icon: CalendarCheck,
    tone: days === 15 && n > 0 ? "attention" : "info" };
}

const gm = (f: Facts): BrokerGroup[] => [
  { id: "book", title: W.groups.book, tiles: [
    { id: "policies", label: "Policies in force", value: f.glance.policies,
      sub: N(f.glance.clients, "client", "clients"),
      area: "broker-clients.list", icon: Briefcase, tone: "accent" },
    { id: "premium", label: "Annual premium in force",
      value: money(f.glance.premium), sub: "Net of VAT, all insurers",
      area: "broker-insights.book", icon: Wallet, tone: "accent" }] },
  { id: "renewals", title: W.groups.renewals, tiles: [
    renewal(f, 15), renewal(f, 30), renewal(f, 45)] },
  { id: "attention", title: W.groups.attention, tiles: [
    { id: "overdue", label: "Overdue premiums", value: money(f.owed.fils),
      sub: `${N(f.owed.clients, "client", "clients")}, ` +
        N(f.owed.invoices, "invoice", "invoices"),
      area: "bkprem.pastdue", icon: CircleAlert,
      tone: alert(f.owed.invoices) },
    { id: "late", label: "Past the insurer follow-up target",
      value: f.motorLate + f.medicalLate,
      sub: `${f.motorLate} motor, ${f.medicalLate} medical`,
      area: "broker-claimdesk.board", icon: AlarmClock,
      tone: alert(f.motorLate + f.medicalLate) },
    { id: "mismatch", label: "Mismatches waiting for sign-off",
      value: f.commission.mismatches,
      sub: `${N(f.commission.withMismatch, "statement", "statements")} ` +
        `to resolve, ${f.commission.readyToSign} ready to sign off`,
      area: "broker-commission.statements", icon: ShieldCheck,
      tone: alert(f.commission.mismatches) },
    { id: "cross", label: "Cross-sell chances", value: f.cross,
      sub: "Motor without medical cover, or the reverse",
      area: "broker-insights.book", icon: Users, tone: "info" }] },
];

const manager = (f: Facts): BrokerGroup[] => [
  { id: "pipeline", title: W.groups.pipeline, tiles: f.stages.map((r) => ({
    id: r.stage, label: STAGE_WORD[r.stage] ?? r.stage, value: r.count,
    sub: <Money value={r.premium} size="sm" />, area: "crm.pipeline",
    icon: Briefcase, tone: "info" as KitTone })) },
  { id: "quotes", title: W.groups.quotes, tiles: [
    { id: "q-client", label: "Waiting for the client",
      value: f.quotes.forClient, sub: "Issued or shared, still valid",
      area: "broker-quotes.list", icon: FileText, tone: "info" },
    { id: "q-past", label: "Past their valid-until day",
      value: f.quotes.pastDay, sub: "A new version, or let them expire",
      area: "broker-quotes.list", icon: AlarmClock,
      tone: alert(f.quotes.pastDay) },
    { id: "q-place", label: "Accepted, cover to place",
      value: f.quotes.toPlace, sub: "The producer places the cover",
      area: "broker-quotes.list", icon: ShieldCheck, tone: "accent" },
    { id: "risk", label: "Ending within 30 days, no quote yet",
      value: f.atRisk, sub: "At risk of lapsing without a renewal",
      area: "broker-renewals.list", icon: CalendarCheck,
      tone: alert(f.atRisk) }] },
];

const handler = (f: Facts): BrokerGroup[] => [
  { id: "mine", title: W.groups.mine, tiles: [
    { id: "my-quotes", label: "My quotations waiting",
      value: f.quotesMine.forClient,
      sub: `${f.quotesMine.toPlace} accepted, cover to place`,
      area: "broker-quotes.list", icon: FileText, tone: "info" },
    { id: "my-renew", label: "My renewals due in 30 days",
      value: f.windowsMine.d30,
      sub: `${f.windowsMine.d45} within 45 days`,
      area: "broker-renewals.list", icon: CalendarCheck,
      tone: f.windowsMine.d15 > 0 ? "attention" : "info" },
    { id: "my-claims", label: "My clients' open claims",
      value: f.openMine, sub: "Motor and medical, not yet closed",
      area: "broker-motorclaims.list", icon: ShieldCheck, tone: "info" },
    { id: "my-owed", label: "My clients' overdue premiums",
      value: money(f.owedMine.fils),
      sub: N(f.owedMine.clients, "client", "clients"),
      area: "bkprem.pastdue", icon: CircleAlert,
      tone: alert(f.owedMine.invoices) }] },
  { id: "messages", title: W.groups.messages, tiles: [
    { id: "my-messages", label: "Messages waiting for a reply",
      value: f.messagesMine, sub: "The client wrote last",
      area: "broker-comms.inbox", icon: Inbox,
      tone: alert(f.messagesMine) },
    { id: "my-endorse", label: "Group medical changes for me",
      value: f.endorsements.handler, sub: "Waiting for the account handler",
      area: "broker-group-medical.companies", icon: Users,
      tone: "info" }] },
];

const backOffice = (f: Facts): BrokerGroup[] => [
  { id: "collect", title: W.groups.collect, tiles: [
    { id: "due", label: "Premiums due", value: money(f.due.fils),
      sub: N(f.due.invoices, "invoice", "invoices"),
      area: "bkprem.premiums", icon: Banknote, tone: "info" },
    { id: "overdue", label: "Overdue", value: money(f.owed.fils),
      sub: `${N(f.owed.clients, "client", "clients")}, ` +
        N(f.owed.invoices, "invoice", "invoices"),
      area: "bkprem.pastdue", icon: CircleAlert,
      tone: alert(f.owed.invoices) },
    { id: "links", label: "Payment links sent", value: f.links,
      sub: "Sent or opened, not yet paid (Demo links)",
      area: "bkprem.premiums", icon: CreditCard, tone: "info" }] },
  { id: "reconcile", title: W.groups.reconcile, tiles: [
    { id: "statements", label: "Insurer statements to reconcile",
      value: f.commission.unsigned,
      sub: `${f.commission.mismatches} mismatches to resolve`,
      area: "broker-commission.statements", icon: ShieldCheck,
      tone: alert(f.commission.mismatches) },
    { id: "endorse", label: "Group medical changes to invoice",
      value: f.endorsements.backOffice, sub: "Waiting for the back office",
      area: "broker-group-medical.companies", icon: MessageCircleQuestion,
      tone: "info" }] },
];

export const GROUPS_FOR: Record<BrokerSeat, (f: Facts) => BrokerGroup[]> =
  { gm, manager, handler, "back-office": backOffice };

/** The sentence the Home leads with: the two things to know first. */
export function sentenceFor(seat: BrokerSeat, f: Facts): string {
  switch (seat) {
    case "gm":
      return `${N(f.windows.d15, "renewal", "renewals")} due in 15 days, ` +
        `${N(f.owed.clients, "client", "clients")} overdue on premium.`;
    case "manager":
      return `${N(f.quotes.forClient, "quotation waits", "quotations wait")}` +
        ` for clients, ${N(f.atRisk, "renewal is", "renewals are")} at risk.`;
    case "handler":
      return `${N(f.quotesMine.forClient, "quotation waits",
        "quotations wait")} for your clients, ` +
        `${N(f.windowsMine.d30, "renewal is", "renewals are")} due in 30 ` +
        "days.";
    default:
      return `${N(f.owed.invoices, "premium is", "premiums are")} overdue,` +
        ` ${N(f.commission.unsigned, "insurer statement waits",
          "insurer statements wait")} to reconcile.`;
  }
}
