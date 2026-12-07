/**
 * Which company the e2e build opens when a page names none.
 *
 * The deployed app opens the insurance broker (tenant.ts,
 * APP_DEFAULT_TENANT). The existing browser specs were written against
 * the bank and open `/`, so a test build pins the bank for all of them
 * in this one place: VITE_DEFAULT_TENANT=zarqan, read by tenant.ts at
 * build time. E2E_COMPANY=broker builds the app as deployed instead
 * (the broker specs, e2e/broker-*.spec.ts, always name `?tenant=sahra`
 * themselves, so they pass under either build).
 */
export const BANK = "zarqan";

/** "bank" (the default) or "broker", from E2E_COMPANY. */
export function e2eCompany(env = process.env) {
  const c = env.E2E_COMPANY ?? "bank";
  if (c !== "bank" && c !== "broker") {
    throw new Error(`E2E_COMPANY must be "bank" or "broker", got "${c}"`);
  }
  return c;
}

/** The env a `vite build` of the e2e app needs for that company. */
export function e2eBuildEnv(env = process.env) {
  return e2eCompany(env) === "bank" ? { VITE_DEFAULT_TENANT: BANK } : {};
}
