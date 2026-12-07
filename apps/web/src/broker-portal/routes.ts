/**
 * Where each client page lives. The shell (W15a) mounts the pages;
 * these are the hash routes the pages link to each other with. Change
 * them here only.
 */
export type PortalPage = "home" | "quotes" | "cover" | "network" | "claims"
  | "payments" | "documents" | "messages";

export const PORTAL_BASE = "#/client";

export const portalHref = (page: PortalPage, id?: string): string =>
  page === "home" ? `${PORTAL_BASE}`
    : `${PORTAL_BASE}/${page}${id === undefined ? "" : `/${id}`}`;
