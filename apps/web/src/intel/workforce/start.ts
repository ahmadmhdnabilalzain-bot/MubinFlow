import { tenantConfig } from "../../tenant/tenant";

/**
 * Is this page the insurance broker's company? The HR intelligence
 * pages open with the company's own starting profile, not the bank's:
 * the broker has no bank or insurer sector target and no Central Bank
 * exit steps (F0c). The tenant does not change while a page is open.
 */
export const isBrokerCompany = (): boolean =>
  tenantConfig().sector.profile === "broker";
