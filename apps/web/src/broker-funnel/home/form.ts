import type { Contact } from "./model";
import {
  homeProblem, type Dwelling, type HomeEmirate, type HomeInput,
  type SecurityFeature, type Tenure,
} from "./source";

/**
 * The journey's form as the buyer fills it: plain strings in the
 * inputs, turned into a `HomeInput` only when it is complete. Sums are
 * typed in whole dirhams; the stored input is whole fils.
 */
export interface Form {
  contact: Contact;
  address: string;
  emirate: HomeEmirate;
  dwelling: Dwelling;
  tenure: Tenure;
  area: string;
  built: string;
  security: readonly SecurityFeature[];
  building: boolean;
  buildingAed: string;
  contents: boolean;
  contentsAed: string;
  belongings: boolean;
  belongingsAed: string;
  helpers: string;
  liability: string;
  accidental: boolean;
  moreAccommodation: boolean;
}

export const emptyForm = (c: Partial<Contact> = {}): Form => ({
  contact: { name: c.name ?? "", email: c.email ?? "",
    phone: c.phone ?? "" },
  address: "", emirate: "dubai", dwelling: "apartment", tenure: "tenant",
  area: "", built: "", security: [], building: false, buildingAed: "",
  contents: true, contentsAed: "", belongings: false, belongingsAed: "",
  helpers: "0", liability: "0", accidental: false,
  moreAccommodation: false,
});

const EMAIL = /^[^\s@]+@[^\s@]+$/;
const PHONE = /^[+0-9 ()-]{7,}$/;

export const emailOk = (e: string): boolean => EMAIL.test(e.trim());
export const phoneOk = (p: string): boolean => PHONE.test(p.trim());

const whole = (s: string): number => {
  const n = Number(s.replace(/[, ]/g, ""));
  return Number.isFinite(n) ? Math.round(n) : 0;
};

/** What a typical home of this size is worth to rebuild or to fill,
 * whole dirhams. A starting point the buyer can change. */
export function suggest(f: Pick<Form, "area" | "dwelling">):
  { building: number; contents: number } {
  const area = whole(f.area);
  const sqm = area > 0 ? area : f.dwelling === "villa" ? 300 : 100;
  return f.dwelling === "villa"
    ? { building: Math.round(sqm * 5000 / 10000) * 10000,
      contents: Math.max(100_000, Math.round(sqm * 800 / 10000) * 10000) }
    : { building: 0,
      contents: Math.max(50_000, Math.round(sqm * 1000 / 5000) * 5000) };
}

/** The home as the engine reads it. A box not ticked is no cover. */
export function inputOf(f: Form): HomeInput {
  const fils = (on: boolean, v: string): number =>
    on ? whole(v) * 100 : 0;
  return { emirate: f.emirate, dwelling: f.dwelling, tenure: f.tenure,
    areaSqm: whole(f.area), builtYear: whole(f.built),
    security: f.security, buildingFils: fils(f.building, f.buildingAed),
    contentsFils: fils(f.contents, f.contentsAed),
    belongingsFils: fils(f.belongings, f.belongingsAed),
    helpers: whole(f.helpers), liabilityAed: whole(f.liability),
    accidental: f.accidental && f.contents,
    moreAccommodation: f.moreAccommodation };
}

/** What is wrong with the contact and the home, in plain words, or
 * null. The home step and the cover step check their own part. */
export function aboutProblem(f: Form): string | null {
  if (f.contact.name.trim() === "") return "Please add your full name.";
  if (!emailOk(f.contact.email)) return "Check the email address.";
  if (!phoneOk(f.contact.phone)) return "Check the mobile number.";
  return null;
}

export function homePartProblem(f: Form): string | null {
  if (f.address.trim().length < 6) {
    return "Please add the home's address: unit or villa, building or " +
      "community.";
  }
  const sqm = whole(f.area);
  if (sqm < 20 || sqm > 2000) {
    return "The size should be between 20 and 2,000 square metres.";
  }
  const built = whole(f.built);
  if (built < 1970 || built > 2026) {
    return "The year built should be between 1970 and 2026.";
  }
  return null;
}

export function coverProblem(f: Form): string | null {
  if (f.building && whole(f.buildingAed) === 0) {
    return "Add the rebuild cost of the building.";
  }
  if (f.contents && whole(f.contentsAed) === 0) {
    return "Add the value of your contents.";
  }
  if (f.belongings && whole(f.belongingsAed) === 0) {
    return "Add the value of the belongings you take out.";
  }
  return homeProblem(inputOf(f));
}

export const formProblem = (f: Form): string | null =>
  aboutProblem(f) ?? homePartProblem(f) ?? coverProblem(f);

export const toggleSecurity = (f: Form, x: SecurityFeature): Form => ({
  ...f, security: f.security.includes(x)
    ? f.security.filter((y) => y !== x) : [...f.security, x] });

/** After the home changes: building cover is for a villa owner only. */
export function settle(f: Form): Form {
  const canBuild = f.dwelling === "villa" && f.tenure === "owner";
  return canBuild ? f : { ...f, building: false };
}
