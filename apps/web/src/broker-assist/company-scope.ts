import type { Fils } from "@payroll/engine";
import { diffDays, IN_FORCE } from "./source";
import type { BrokerBook, Emirate, NetworkTier } from "./source";

/**
 * WHAT A COMPANY CONTACT MAY ASK ABOUT: the company's own cover, as
 * counts and dates. By construction there is no field for a member's
 * name, a diagnosis or a medical claim: staff medical claims are only
 * a count. Another company's records are never copied in. Pure.
 */
export type Category = "A" | "B" | "C";

/** The demo's categories are the three network tiers of a plan. */
export const CATEGORY_OF: Record<NetworkTier, Category> =
  { premier: "A", standard: "B", essential: "C" };

export interface CategoryRow {
  category: Category;
  tier: NetworkTier;
  planName: string;
  policyNo: string;
  employees: number;
  dependants: number;
  limitFils: Fils;
  coPayPct: number;
  maternity: boolean;
  dentalFils: Fils;
  opticalFils: Fils;
}

/** A live policy of the company: the name the page shows, the end. */
export interface CompanyPolicy {
  policyNo: string;
  line: "motor" | "medical";
  planName: string;
  insurerName: string;
  end: string;
  daysToEnd: number;
}

export interface CompanyInvoice {
  invoiceNo: string;
  /** Which policy it is for, as the page names it. */
  what: string;
  dueOn: string;
  totalFils: Fils;
  late: boolean;
}

export interface CompanyVehicle {
  plate: string;
  label: string;
  registrationExpiry: string;
  policyNo: string | null;
  policyEnd: string | null;
}

export interface CompanyScope {
  companyId: string;
  name: string;
  emirate: Emirate;
  today: string;
  categories: readonly CategoryRow[];
  policies: readonly CompanyPolicy[];
  invoices: readonly CompanyInvoice[];
  vehicles: readonly CompanyVehicle[];
  /** Open staff medical claims: a count and nothing else. */
  openMedicalClaims: number;
}

const CLOSED = ["closed", "paid", "declined", "settled", "authorised"];

export function companyScope(b: BrokerBook, companyId: string)
  : CompanyScope | null {
  const co = b.clients.find((c) => c.id === companyId &&
    c.kind === "company");
  if (co === undefined) return null;
  const mine = b.policies.filter((p) => p.clientId === companyId);
  const categories: CategoryRow[] = mine
    .filter((p) => p.kind === "medical_group" && IN_FORCE.includes(p.status))
    .flatMap((p) => {
      const plan = b.rating.medical.find((m) => m.id === p.medicalPlanId);
      if (plan === undefined) return [];
      const ms = b.members.filter((m) => m.policyId === p.id &&
        m.leftOn === undefined);
      return [{ category: CATEGORY_OF[plan.networkTier],
        tier: plan.networkTier, planName: plan.name, policyNo: p.policyNo,
        employees: ms.filter((m) => m.relation === "employee").length,
        dependants: ms.filter((m) => m.relation !== "employee").length,
        limitFils: plan.annualLimitFils, coPayPct: plan.coPayPct,
        maternity: plan.maternityLimitFils !== null,
        dentalFils: plan.dentalLimitFils,
        opticalFils: plan.opticalLimitFils }];
    });
  const insurer = (id: string): string =>
    b.insurers.find((i) => i.id === id)?.name ?? "";
  const policies: CompanyPolicy[] = mine
    .filter((p) => IN_FORCE.includes(p.status)).map((p) => ({
      policyNo: p.policyNo, line: p.kind === "medical_group"
        ? "medical" : "motor",
      planName: b.rating.medical.find((m) => m.id === p.medicalPlanId)
        ?.name ?? "Fleet", insurerName: insurer(p.insurerId), end: p.end,
      daysToEnd: diffDays(b.today, p.end) }));
  const whatOf = (policyId: string | undefined): string => {
    const k = mine.find((p) => p.id === policyId)?.kind;
    return k === undefined ? "" : k === "medical_group"
      ? "group medical policy" : "fleet policy";
  };
  const invoices: CompanyInvoice[] = b.invoices
    .filter((i) => i.clientId === companyId &&
      ["invoiced", "link-sent", "part-paid", "overdue"].includes(i.status))
    .map((i) => ({ invoiceNo: i.invoiceNo, what: whatOf(i.policyId),
      dueOn: i.dueOn,
      totalFils: i.totalFils, late: i.dueOn < b.today }))
    .sort((x, y) => (x.dueOn < y.dueOn ? -1 : 1));
  const vehicles: CompanyVehicle[] = b.vehicles
    .filter((v) => v.ownerId === companyId).map((v) => {
      const pol = mine.find((p) => p.vehicleIds.includes(v.id) &&
        IN_FORCE.includes(p.status));
      return { plate: v.plate, label: `${v.year} ${v.make} ${v.model}`,
        registrationExpiry: v.registrationExpiry,
        policyNo: pol?.policyNo ?? null, policyEnd: pol?.end ?? null };
    });
  const claims = b.claims.filter((c) => c.clientId === companyId &&
    c.kind !== "motor" && !CLOSED.includes(c.status)).length;
  return { companyId, name: co.name, emirate: co.emirate, today: b.today,
    categories, policies, invoices, vehicles, openMedicalClaims: claims };
}

/** True when the date is in the same month as today. */
export const thisMonth = (today: string, iso: string | null): boolean =>
  iso !== null && iso.slice(0, 7) === today.slice(0, 7) &&
  diffDays(today, iso) >= -31;
