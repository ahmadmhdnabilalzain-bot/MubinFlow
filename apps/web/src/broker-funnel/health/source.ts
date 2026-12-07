/**
 * The only file of the health journey that imports the broker data
 * set (the boundaries test lists it). Everything else reads through
 * here, so the data's own paths never spread.
 */
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { ONLINE_PLANS, isOnlinePlanId, LOWER_SALARY_CEILING_AED }
  from "@payroll/demo-data/broker/health-online";
import { addDays } from "@payroll/demo-data/broker/dates";
import { PHARMACIES } from "@payroll/demo-data/broker/extra-w15b";
import { INSURERS, NETWORKS, TPAS, tpaForInsurer }
  from "@payroll/demo-data/broker/reference";
import { BROKER_NOW, BROKER_VAT_BPS }
  from "@payroll/demo-data/broker/types";
import type { BrokerBook, Emirate }
  from "@payroll/demo-data/broker/types";
import type { AreaOfCover, OnlinePlan, PlanTier }
  from "@payroll/demo-data/broker/health-online";

export { addDays, INSURERS, NETWORKS, ONLINE_PLANS, PHARMACIES, TPAS,
  BROKER_NOW, BROKER_VAT_BPS, isOnlinePlanId, tpaForInsurer,
  LOWER_SALARY_CEILING_AED };
export type { AreaOfCover, BrokerBook, Emirate, OnlinePlan, PlanTier };

/** The demo's today, `YYYY-MM-DD` (Tuesday 27 October 2026). */
export const TODAY: string = BROKER_NOW.slice(0, 10);

let built: BrokerBook | null = null;

/** The broker book, built once per page load (pure, deterministic). */
export function baseBook(): BrokerBook {
  built ??= buildBrokerBook();
  return built;
}
