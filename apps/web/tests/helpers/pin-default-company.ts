import { setDefaultTenant } from "../../src/tenant/tenant";

/**
 * The deployed app opens the insurance broker when the address names no
 * company; the existing unit suite was written against the bank. This
 * one setup file pins the bank for every test (a spec still names any
 * company with `?tenant=`), unless UNIT_COMPANY=broker is set.
 */
setDefaultTenant(process.env["UNIT_COMPANY"] === "broker" ? null : "zarqan");
