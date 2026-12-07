/**
 * The sales people port: how the campaigns read the leads and the
 * contacts of the sales pages without importing that folder (a module
 * is reached through a port, and the port has a fallback when the owner
 * is off). The owner wires it once in its `install()` hook. With no
 * port wired, the lists are empty and a campaign reaches clients only.
 * Names here avoid the owner's folder name on purpose.
 */
export interface PortLead {
  id: string; name: string; contactName: string; email: string;
  owner: string;
}
export interface PortContact {
  id: string; name: string; email: string; owner: string;
  isCompany: boolean;
}
export interface PeoplePort {
  (state: unknown): { leads: PortLead[]; contacts: PortContact[] };
}

let port: PeoplePort | null = null;

export const setPeoplePort = (p: PeoplePort | null): void => { port = p; };

export const salesPeople = (state: unknown): ReturnType<PeoplePort> =>
  port === null ? { leads: [], contacts: [] } : port(state);
