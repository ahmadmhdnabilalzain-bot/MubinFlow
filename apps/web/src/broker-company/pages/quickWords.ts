/**
 * The words and targets of the company overview's quick actions
 * (Quick.tsx). English only: Arabic is parked for the broker edition.
 * A link to a page this build does not have turns into "Coming next".
 */
export const QUICK_HEAD = "Quick actions";
export const QUICK_SOON = "Coming next";

export interface QuickAction { id: string; title: string; line: string;
  href: string }

export const QUICK_ACTIONS: readonly QuickAction[] = [
  { id: "joiner", title: "Add a joiner",
    line: "Add a new member to the group medical policy.",
    href: "#/client/members" },
  { id: "vehicle", title: "Add a vehicle",
    line: "Add a vehicle to the fleet policy.", href: "#/client/fleet" },
  { id: "pay", title: "Pay", line: "Card, wallet or instalments (demo).",
    href: "#/client/payments" },
  { id: "fleet", title: "Quote a new fleet",
    line: "Request a quotation for more vehicles.",
    href: "#/client/request/fleet" },
  { id: "group", title: "Quote group medical",
    line: "Request a quotation for staff health cover.",
    href: "#/client/request/group-medical" },
  { id: "property", title: "Quote property",
    line: "Request a quotation for offices, shops, warehouses or " +
      "factories.", href: "#/client/request/property" },
];
