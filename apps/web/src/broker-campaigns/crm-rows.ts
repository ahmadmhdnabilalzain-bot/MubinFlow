import type { CrmState } from "../crm/model";
import { world } from "../crm/world";
import type { ContactRow, LeadRow } from "./people";

/**
 * The only file of this module that reads the sales slice: the leads
 * and the contacts as the plain rows the audience needs. A lead that
 * is already converted is left out (it is a client or a contact now).
 */
export function salesRows(s: CrmState): {
  leads: LeadRow[]; contacts: ContactRow[] } {
  const w = world(s);
  return {
    leads: w.leads.filter((l) => l.state !== "converted"
      && l.state !== "disqualified").map((l) => ({ id: l.id,
      name: l.name, contactName: l.contactName, email: l.email,
      owner: l.owner })),
    contacts: w.contacts.map((c) => ({ id: c.id, name: c.name,
      email: c.email, owner: c.owner, isCompany: c.companyId !== null })),
  };
}
