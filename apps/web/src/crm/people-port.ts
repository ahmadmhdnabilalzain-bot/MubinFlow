import type { DemoState } from "../demo/state";
import type { PeoplePort } from "../kernel/people-port";
import { world } from "./world";

/**
 * The leads and contacts as the plain rows a campaign audience needs. A
 * lead already converted or disqualified is left out (it is a client or
 * a contact now, or not wanted).
 */
export const peopleOfCrm: PeoplePort = (state) => {
  const w = world((state as DemoState).crm);
  return {
    leads: w.leads.filter((l) => l.state !== "converted"
      && l.state !== "disqualified").map((l) => ({ id: l.id,
      name: l.name, contactName: l.contactName, email: l.email,
      owner: l.owner })),
    contacts: w.contacts.map((c) => ({ id: c.id, name: c.name,
      email: c.email, owner: c.owner, isCompany: c.companyId !== null })),
  };
};
