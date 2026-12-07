import { portalScope, withStoryClaims } from "../broker-portal/scope";
import { clientView } from "../broker-client/scope";
import type { DemoState } from "../demo/state";
import { companyScope } from "./company-scope";
import { staffData } from "./staff-data";
import type { BrokerBook } from "./source";
import { visibleBook } from "./visible";
import type { Ctx, Viewer } from "./types";

/**
 * The person the chat is for, and the one context it answers from.
 * A client sign-in names an individual head or a company contact; every
 * other broker seat is staff. Anything else gets no chat (null).
 */
export function viewerOf(s: Pick<DemoState, "clientId" | "role"
  | "signedIn">, book: BrokerBook): Viewer | null {
  if (!s.signedIn) return null;
  if (typeof s.clientId === "string" && s.clientId !== "") {
    const c = book.clients.find((x) => x.id === s.clientId);
    if (c === undefined) return null;
    return c.kind === "company" ? { kind: "company", companyId: c.id }
      : { kind: "individual", clientId: c.id };
  }
  return { kind: "staff", role: s.role };
}

/** Only the viewer's own records are read into the context. */
export function ctxOf(s: DemoState, whole: BrokerBook): Ctx | null {
  // One scope for the whole assistant (visible.ts); online buyers too.
  const book = visibleBook(s, s.role, whole);
  const viewer = viewerOf(s, book);
  if (viewer === null) return null;
  const base = { viewer, book, today: book.today, scope: null,
    company: null, staff: null };
  if (viewer.kind === "individual") {
    const sc = portalScope(clientView(book, viewer.clientId), book);
    return { ...base, scope: sc === null ? null : withStoryClaims(sc,
      s.brokerMc.cases, s.brokerPortalClaims) };
  }
  if (viewer.kind === "company") {
    return { ...base, company: companyScope(book, viewer.companyId) };
  }
  return { ...base, staff: staffData(book, s) };
}
