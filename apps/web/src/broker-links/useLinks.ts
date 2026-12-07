import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { mayOpen } from "../nav/registry";
import { seatOf, type Seat } from "../nav/seats";
import { tenantConfig } from "../tenant/tenant";
import {
  KINDS, LISTS, whereOf, type ListId, type Ref, type Where,
} from "./targets";

/**
 * The one rule for every cross link: the href of a record's page, or
 * null. Null when the company is not a broker, when the seat is a
 * client's or a support seat (they have their own route maps), when the
 * page's own gate (targets.ts) refuses the seat, or when the shell's
 * route guard (`mayOpen`) does. A screen draws a link only for a
 * non-null href, so a seat is never sent to a page that refuses it.
 */
function gate(seat: Seat, broker: boolean, roles: readonly string[] | null,
  w: Where): string | null {
  if (!broker || seat.client !== undefined ||
    seat.support !== undefined) return null;
  if (roles !== null && !roles.includes(seat.role)) return null;
  return mayOpen(seat, w) ? hrefOf(w.section, ...w.rest) : null;
}

export const linkFor = (seat: Seat, broker: boolean, r: Ref)
  : string | null => gate(seat, broker, KINDS[r.kind].roles, whereOf(r));

/** The same rule for a list page (a figure's "open the list"). */
export const listLinkFor = (seat: Seat, broker: boolean, id: ListId)
  : string | null => gate(seat, broker, LISTS[id].roles, LISTS[id].where);

/** `linkFor` for the signed-in seat of this company. */
export function useLinks(): (r: Ref) => string | null {
  const { state } = useDemo();
  const seat = seatOf(state);
  const broker = tenantConfig().sector.profile === "broker";
  return (r) => linkFor(seat, broker, r);
}

/** `listLinkFor` for the signed-in seat of this company. */
export function useListLinks(): (id: ListId) => string | null {
  const { state } = useDemo();
  const seat = seatOf(state);
  const broker = tenantConfig().sector.profile === "broker";
  return (id) => listLinkFor(seat, broker, id);
}
