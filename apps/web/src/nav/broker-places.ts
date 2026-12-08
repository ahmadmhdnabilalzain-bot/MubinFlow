import type { MessageKey } from "../i18n/t";
import type { Role } from "../demo/state";
import { isBrokerCompany } from "../broker-client/viewer";
import { clientWords } from "../tenant/clientword";
import type { Area } from "./types";

/**
 * The broker company's navigation (J1). The broker's own pages and the
 * shared sales pages sit under ONE bar word, "Insurance", in plain
 * groups: Clients, Sales, Claims, Group medical, Fleet, Back office,
 * Insights, Compliance. Every other company keeps each area where its
 * own file puts it, so no bank page moves; HR, payroll and finance
 * areas stay under their own words for the seats that have them.
 *
 * One table, one place: an area id and the group it joins (and, where
 * the shared word reads badly for a broker, a label of its own). An id
 * a company does not have is never listed, so the table is safe to
 * grow. `placeArea` is the only function that reads it.
 */
export interface Place {
  group: string;
  label?: string;
  /** Replaces the area's own roles in the broker company. */
  roles?: readonly Role[];
}

/** The sales seats of a broker: the CRM pages are the pipeline, leads
 * and renewals, which the sales team manager and the producers work. */
const SALES: readonly Role[] = ["hr", "gm", "manager", "employee"];

/** A CRM page in the Sales group, opened to the sales seats. */
const crm = (group: string, label?: string): Place =>
  ({ group, roles: SALES, ...(label === undefined ? {} : { label }) });

export const BROKER_PLACES: Readonly<Record<string, Place>> = {
  // Clients: who they are, what we hold of theirs, how we reach them.
  "broker-clients.list": { group: "clients" },
  "crm.contacts": crm("clients", "Contacts and companies"),
  "broker-docs.onboarding": { group: "clients" },
  "broker-docs.scan": { group: "clients" },
  "broker-docread.samples": { group: "clients" },
  "broker-comms.inbox": { group: "clients" },
  "broker-comms.templates": { group: "clients" },
  "broker-expiry.list": { group: "clients" },
  "broker-client.access": { group: "clients" },
  // Sales: pipeline, quotations, renewals, binding.
  "crm.overview": crm("sales", "Sales overview"),
  "crm.leads": crm("sales"),
  "crm.pipeline": crm("sales", "Pipeline"),
  "broker-quotes.list": { group: "sales" },
  "broker-quotes.new": { group: "sales" },
  "broker-property.list": { group: "sales" },
  "broker-funnel.unfinished": { group: "sales" },
  "crm.quotes": crm("sales", "Pipeline quotations"),
  "broker-renewals.list": { group: "sales", label: "Renewals" },
  "crm.renewals": crm("sales", "Renewals list"),
  "broker.bind-issue": crm("sales"),
  "crm.activities": crm("sales", "Follow-ups and calls"),
  "crm.nudges": crm("sales", "Quotation follow-ups"),
  "crm.reports": crm("sales", "Sales reports"),
  "broker-campaigns.list": { group: "sales", roles: ["gm", "manager"] },
  // Claims.
  "broker-motorclaims.list": { group: "claims", label: "Motor claims" },
  "broker-motorclaims.intake": { group: "claims" },
  "broker-medical-claims.list": { group: "claims" },
  "broker-claimdesk.board": { group: "claims" },
  "broker-claimdesk.inbox": { group: "claims" },
  "broker-claimdesk.settings": { group: "claims" },
  // One group each.
  "broker-group-medical.companies": { group: "group-medical" },
  "broker-fleets.list": { group: "fleet" },
  // Back office: premiums and commission.
  "bkprem.premiums": { group: "back-office" },
  "bkprem.pastdue": { group: "back-office" },
  "bkprem.cash": { group: "back-office" },
  "broker-commission.overview": { group: "back-office" },
  "broker-commission.statements": { group: "back-office" },
  "broker-commission.splits": { group: "back-office" },
  "broker-commission.expected": { group: "back-office" },
  "broker-commission.vat": { group: "back-office" },
  "broker-insurers.overview": { group: "back-office" },
  "broker-insurers.prepare": { group: "back-office" },
  // The sales ledger (invoices to clients, receipts, aged balances) is
  // a back-office job; it keeps its own seats and leaves the payroll
  // finance links (journal, gratuity, cost, assets) behind.
  "sales.customers": { group: "back-office", label: "Invoiced clients" },
  "sales.quotes": { group: "back-office" },
  "sales.invoices": { group: "back-office" },
  "sales.receipts": { group: "back-office" },
  "sales.aging": { group: "back-office" },
  "broker-insights.book": { group: "insights" },
  "broker-paycom.performance": { group: "insights" },
  "broker-compliance.audit": { group: "compliance" },
};

/** The generic commissions module is, for a broker, the outside agents
 * (Demo): sample agents paid on their own, apart from the insurer
 * statements. They keep their place; only the words change. */
const BROKER_RELABEL: Readonly<Record<string, string>> = {
  "commissions.statements": "Outside agents (Demo)",
  "commissions.clawbacks": "Outside agents: cancelled policies (Demo)",
  "commissions.settings": "Outside agents: settings (Demo)",
  "commissions.report": "Outside agents: commission report (Demo)",
  // The Home row names the Inbox list and the Notices page as the
  // broker does (one word each); their Arabic words stay.
  "ops.tasks": "Inbox",
  "ops.announcements": "Notices",
};

/** Relabelled areas whose Arabic words are left as shipped. */
const KEEP_AR: ReadonlySet<string> = new Set(["ops.tasks",
  "ops.announcements"]);

/** Office-running areas a broker's office does not have (IT stock,
 * equipment records, company cars, traffic fines, fleet reminders).
 * The broker company lists them for no seat, so the Home chip row
 * keeps only what a broker office also has. Any other company still
 * lists them. */
export const BROKER_HIDDEN: ReadonlySet<string> = new Set([
  "it.stock", "it.assets", "fleet.vehicles", "fleet.fines",
  "fleet.reminders",
]);

/** The area as this company lists it: in the broker company, an area in
 * the table moves under the Insurance word. Any other company gets the
 * same object back, untouched. */
export function placeArea(a: Area): Area {
  if (!isBrokerCompany()) return a;
  const hit = CACHE.get(a);
  if (hit !== undefined) return hit;
  const at = BROKER_PLACES[a.id];
  if (BROKER_HIDDEN.has(a.id)) {
    const off: Area = { ...a, roles: [] };
    CACHE.set(a, off);
    return off;
  }
  const relabel = BROKER_RELABEL[a.id];
  const placed: Area = at === undefined ? relabel === undefined ? a
    : { ...a, label: { en: relabel, ar: KEEP_AR.has(a.id)
      ? a.label.ar : relabel } }
    : { ...a, section: "broker", group: at.group,
      ...(at.roles === undefined ? {} : { roles: at.roles }),
      ...(at.label === undefined ? {} : { label: { en: at.label,
        ar: a.label.ar } }) };
  const moved = clientWordsOf(placed);
  CACHE.set(a, moved);
  return moved;
}

/** A broker says "client": the sales and ledger areas' English label,
 * blurb and search words get the tenant's word (search keeps the old
 * word too, so "customer" still finds the page). */
function clientWordsOf(a: Area): Area {
  if (!/^(sales|ledger)\./.test(a.id)) return a;
  const kw = a.keywords === undefined ? undefined
    : `${a.keywords} ${clientWords(a.keywords)}`;
  return { ...a, label: { en: clientWords(a.label.en), ar: a.label.ar },
    ...(a.blurb === undefined ? {} : { blurb: clientWords(a.blurb) }),
    ...(kw === undefined ? {} : { keywords: kw }) };
}

const CACHE = new WeakMap<Area, Area>();

/**
 * Seat names for the broker company: the bank's names stay for every
 * other company. A key only for the seats that have a broker name.
 */
export const BROKER_ROLE_KEY: Partial<Record<Role, MessageKey>> = {
  gm: "shell.roleBrokerGm", manager: "shell.roleBrokerManager",
  employee: "shell.roleBrokerEmployee",
};

export const roleKeyFor = (role: Role, bank: MessageKey): MessageKey =>
  (isBrokerCompany() ? BROKER_ROLE_KEY[role] : undefined) ?? bank;
