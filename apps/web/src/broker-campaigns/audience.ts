import type { AudienceFilter, Person } from "./model";

/**
 * The audience of a campaign, worked out from filters (pure). Consent
 * comes last: a person whose marketing answer is withdrawn is never in
 * the list that is sent to, and is counted so the page can say how many
 * were left out and why.
 */
export const WITHDRAWN_REASON = "Marketing consent withdrawn";

const holds = (p: Person, f: AudienceFilter): boolean => {
  switch (f.holding) {
    case "any": return true;
    case "motor": return p.holdsMotor;
    case "medical": return p.holdsMedical;
    case "no-motor": return !p.holdsMotor;
    case "no-medical": return !p.holdsMedical;
  }
};

export function filterPeople(people: readonly Person[],
  f: AudienceFilter): Person[] {
  return people.filter((p) => f.kinds.includes(p.kind)
    && (f.who === "any" || (f.who === "companies") === p.isCompany)
    && holds(p, f)
    && (f.renewalMonth === "" || p.renewalMonth === f.renewalMonth)
    && (f.emirate === "" || p.emirate === f.emirate)
    && (f.owner === "" || p.owner === f.owner));
}

export interface Audience {
  /** Everyone the filters match. */
  matching: Person[];
  /** Who will get the message. */
  send: Person[];
  /** Matching people left out because marketing consent is withdrawn. */
  withdrawn: Person[];
}

export function audienceOf(people: readonly Person[],
  f: AudienceFilter): Audience {
  const matching = filterPeople(people, f);
  return { matching,
    send: matching.filter((p) => p.consent !== "withdrawn"),
    withdrawn: matching.filter((p) => p.consent === "withdrawn") };
}
