import { tenantConfig } from "../tenant/tenant";

/**
 * True in the broker company only. The shared page templates read it
 * for the calmer broker header (no default "Open" mark, one count, one
 * download button); every other company keeps the template as it was.
 */
export const brokerLook = (): boolean =>
  tenantConfig().sector.profile === "broker";
