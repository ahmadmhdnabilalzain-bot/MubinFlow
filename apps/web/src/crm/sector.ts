import { tenantConfig } from "../tenant/tenant";

/**
 * Is this company an insurance broker? The one place the CRM asks the
 * tenant about its sector: the broker gets its own template and seed
 * (broker-seed.ts); every other sector, the bank included, keeps the
 * shipped ones, so the bank's CRM shows exactly what it showed before.
 */
export const crmIsBroker = (): boolean =>
  tenantConfig().sector.profile === "broker";
