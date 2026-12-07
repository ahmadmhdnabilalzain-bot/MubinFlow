/**
 * The people at a company client who sign in to the client app
 * (corporate side). All fictional. A contact belongs to ONE company
 * and sees that company only; a household head is not a contact. The
 * stored sign-in word is `client:<company id>~<contact id>`
 * (access.ts), so the seat reads as the company (`clientId`) and the
 * contact says who is asking.
 */
export interface CompanyContact {
  id: string;
  companyId: string;
  name: string;
  /** The job title, as the company would write it. */
  job: string;
  /** What this contact mainly looks after (the Overview leads with it). */
  focus: "group-medical" | "fleet";
  phone: string;
  email: string;
}

export const COMPANY_CONTACTS: readonly CompanyContact[] = [
  { id: "ctc-001-hr", companyId: "cli-001", name: "Noura Al Ketbi",
    job: "HR and Administration Manager", focus: "group-medical",
    phone: "+971 4 555 4552", email: "noura.alketbi@harbour.demo.example" },
  { id: "ctc-001-ops", companyId: "cli-001", name: "Rashid Karim",
    job: "Fleet and Operations Manager", focus: "fleet",
    phone: "+971 58 555 0644", email: "rashid.karim@harbour.demo.example" },
  { id: "ctc-002-adm", companyId: "cli-002", name: "Mariam Al Falasi",
    job: "Administration Manager", focus: "group-medical",
    phone: "+971 4 555 4661", email: "mariam.alfalasi@dunes.demo.example" },
];

/** The contact with this id, or null. */
export const contactById = (id: string | null): CompanyContact | null =>
  id === null ? null
    : COMPANY_CONTACTS.find((c) => c.id === id) ?? null;

/** The contacts of one company. */
export const contactsOf = (companyId: string): CompanyContact[] =>
  COMPANY_CONTACTS.filter((c) => c.companyId === companyId);
