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
export interface Form {
  people: readonly Person[];
  nationality: NationalityGroup;
  emirate: VisaEmirate;
  salary: SalaryBand;
  contact: Contact;
}

export const emptyForm = (contact: Partial<Contact> = {}): Form => ({
  people: [{ id: "p1", relation: "self", name: "", dob: "",
    gender: "male" }],
  nationality: "arab", emirate: "dubai", salary: "middle",
  contact: { name: contact.name ?? "", email: contact.email ?? "",
    phone: contact.phone ?? "" },
});

/** The applicant: the main member carries the contact's name. */
export const applicantOf = (f: Form): Applicant => ({
  people: f.people.map((p) => p.relation === "self"
    ? { ...p, name: f.contact.name } : p),
  nationality: f.nationality, emirate: f.emirate, salary: f.salary,
  contact: f.contact,
});

export const formProblem = (f: Form, today: string): string | null =>
  applicantProblem(applicantOf(f), today);

const nextId = (people: readonly Person[]): string =>
  `p${1 + Math.max(0, ...people.map((p) => Number(p.id.slice(1))))}`;

const GENDER: Record<Relation, Gender> = { self: "male",
  spouse: "female", child: "male", parent: "female" };

export const addPerson = (f: Form, relation: Relation): Form => ({ ...f,
  people: [...f.people, { id: nextId(f.people), relation, name: "",
    dob: "", gender: GENDER[relation] }] });

export const removePerson = (f: Form, id: string): Form => ({ ...f,
  people: f.people.filter((p) => p.id !== id || p.relation === "self") });

export const editPerson = (f: Form, id: string,
  patch: Partial<Person>): Form => ({ ...f,
  people: f.people.map((p) => p.id === id ? { ...p, ...patch } : p) });
