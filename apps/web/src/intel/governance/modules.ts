import { PACKS, resolvePack } from "@payroll/tenant";
import { tenantIdOf } from "../../tenant/tenant";
import {
  modulesFor,
  sectorFrom,
  tenantKindFrom,
  usesWps,
  wpsUnconfirmed,
} from "../../demo/data/governance";
import type { GovModuleId, GovSector, TenantKind }
  from "../../demo/data/governance-types";

/**
 * Which governance modules this tenant has switched on (spec 0.1). The
 * tenant module registry is not on this branch, so the demo reads its
 * tenant from the address: `?sector=bank|insurer|sme` (default bank) and
 * `?tenant=real` to see what a real client gets before anyone switches
 * anything. Read once at load, like a tenant: the navigation, the pages
 * and the item resolver all ask `moduleOn`, so an off module leaves no
 * link, and a typed link to it says "not switched on".
 *
 * When the real registry lands, `moduleOn` reads it instead; nothing else
 * changes.
 */

function search(): string {
  try {
    return typeof window === "undefined" ? "" : window.location.search;
  } catch {
    return "";
  }
}

interface Tenant { kind: TenantKind; sector: GovSector }

/**
 * `?sector=` names the sector when it is given. Without it the demo
 * company is a bank, except the broker company (`?tenant=sahra`),
 * whose own sector is read from its pack: a broker is not a bank, so
 * its binder must not say the bank's salary-file route. The other
 * demo companies keep their long-standing default.
 */
export function sectorOfAddress(q: string): GovSector {
  if (new URLSearchParams(q).get("sector") !== null) return sectorFrom(q);
  const pack = PACKS[tenantIdOf(q)];
  const r = pack === undefined ? null : resolvePack(pack);
  return r !== null && r.ok && r.config.sector.profile === "broker"
    ? "broker" : sectorFrom(q);
}

let tenant: Tenant = { kind: tenantKindFrom(search()),
  sector: sectorOfAddress(search()) };
let flags = modulesFor(tenant.kind, tenant.sector);

export const moduleOn = (id: string): boolean =>
  flags[id as GovModuleId] === true;

export const tenantNow = (): Tenant => tenant;

/** The binder's WPS section follows the tenant's sector (spec 4). */
export const tenantUsesWps = (): boolean => usesWps(tenant.sector);

/** An insurer's route is not confirmed: the binder says so (SP01). */
export const tenantWpsUnconfirmed = (): boolean =>
  wpsUnconfirmed(tenant.sector);

/** Tests (and nothing else) choose the tenant. */
export function setTenantForTests(kind: TenantKind, sector: GovSector)
  : void {
  tenant = { kind, sector };
  flags = modulesFor(kind, sector);
}
