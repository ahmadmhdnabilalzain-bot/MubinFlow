import type {
  Applicant, Contact, Gender, NationalityGroup, Person, Relation,
  SalaryBand, VisaEmirate,
} from "./model";
import { applicantProblem } from "./sale";

/**
 * The step-a form as the buyer fills it: plain strings in the inputs,
 * turned into an Applicant only when it is complete. The main member's
 * name is the contact name, so it is asked once.
 */
export type FormPerson = Omit<Person, "gender"> & { gender: Gender | "" };

export interface Form {
  people: readonly FormPerson[];
  /** Empty until the buyer chooses: gender sets the maternity loading,
   * nationality and salary band set which plans are offered. */
  nationality: NationalityGroup | "";
  emirate: VisaEmirate;
  salary: SalaryBand | "";
  contact: Contact;
}

export const emptyForm = (contact: Partial<Contact> = {}): Form => ({
  people: [{ id: "p1", relation: "self", name: "", dob: "",
    gender: "" }],
  nationality: "", emirate: "dubai", salary: "",
  contact: { name: contact.name ?? "", email: contact.email ?? "",
    phone: contact.phone ?? "" },
});

/** The applicant: the main member carries the contact's name. A choice
 * still empty is read as the first option; `formProblem` stops the
 * journey before any price is shown from one. */
export const applicantOf = (f: Form): Applicant => ({
  people: f.people.map((p) => ({ ...p,
    gender: p.gender === "" ? "male" : p.gender,
    ...(p.relation === "self" ? { name: f.contact.name } : {}) })),
  nationality: f.nationality === "" ? "arab" : f.nationality,
  emirate: f.emirate, salary: f.salary === "" ? "middle" : f.salary,
  contact: f.contact,
});

/** What is wrong with the form: an unmade choice first, then the
 * applicant's own rules. */
export const formProblem = (f: Form, today: string): string | null => {
  const blank = f.people.find((p) => p.gender === "");
  if (blank !== undefined) {
    return "choose a gender for every member (it sets the maternity price)";
  }
  if (f.nationality === "") return "choose a nationality group";
  if (f.salary === "") return "choose a salary band";
  return applicantProblem(applicantOf(f), today);
};

const nextId = (people: readonly FormPerson[]): string =>
  `p${1 + Math.max(0, ...people.map((p) => Number(p.id.slice(1))))}`;

export const addPerson = (f: Form, relation: Relation): Form => ({ ...f,
  people: [...f.people, { id: nextId(f.people), relation, name: "",
    dob: "", gender: "" }] });

export const removePerson = (f: Form, id: string): Form => ({ ...f,
  people: f.people.filter((p) => p.id !== id || p.relation === "self") });

export const editPerson = (f: Form, id: string,
  patch: Partial<FormPerson>): Form => ({ ...f,
  people: f.people.map((p) => p.id === id ? { ...p, ...patch } : p) });
