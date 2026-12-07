import { censusOf, inCover, liveEndorsements, type CensusRow }
  from "../broker-group-medical/census";
import type {
  BrokerGmAction, BrokerGmSlice, GmStatus,
} from "../broker-group-medical/state";
import { addDays } from "@payroll/engine";
import type { FleetEndorsement } from "../broker-fleets/state";
import type { FleetRequest } from "./state";
import type { GmEndorsement } from "../broker-group-medical/state";

/**
 * What a company contact reads of its members and its open requests.
 * A member shows a name, a relation, a category, the plan and a joining
 * date: never a date of birth, an Emirates ID, a visa date or a premium
 * (those stay with the broker). Pure: the same slice gives the same
 * list.
 */
export type MemberState = "in-cover" | "joining" | "leaving";

export interface CompanyMember {
  id: string;
  name: string;
  relation: "employee" | "spouse" | "child";
  /** The company's category: employees by their grade, dependants
   * follow their employee. */
  category: string;
  plan: string;
  joinedOn: string;
  leavingOn: string | null;
  state: MemberState;
  /** Where the change stands, when one is open. */
  step: GmStatus | null;
  dependantOfId: string | null;
}

const CATEGORY = { employee: "Employee", spouse: "Spouse",
  child: "Child" } as const;

/** The members in cover or about to be, newest joiners last. */
export function membersOf(companyId: string, gm: BrokerGmSlice,
  plan: string, today: string): CompanyMember[] {
  const live = liveEndorsements(gm, companyId);
  const stepOf = (id: string): GmStatus | null =>
    live.find((e) => e.subjectId === id)?.status ?? null;
  return censusOf(companyId, gm).flatMap((r) => {
    const gone = r.leftOn !== null && r.leftOn <= today &&
      r.changed !== "left";
    if (gone) return [];
    const leaving = r.leftOn !== null;
    const state: MemberState = leaving ? "leaving"
      : r.joinedOn > today || r.changed === "added" &&
        stepOf(r.id) !== "applied" ? "joining" : "in-cover";
    return [{ id: r.id, name: r.name, relation: r.relation,
      category: CATEGORY[r.relation], plan, joinedOn: r.joinedOn,
      leavingOn: r.leftOn, state, step: stepOf(r.id),
      dependantOfId: r.dependantOfId ?? null }];
  });
}

/** The endorsements the company itself asked for, newest first. */
export const companyAsked = (gm: BrokerGmSlice, companyId: string)
  : GmEndorsement[] => liveEndorsements(gm, companyId)
  .filter((e) => e.requestedBy !== undefined);

/** One request in plain words for the company: what it is, where it
 * stands and who acts next (BROKER-STATES: a step that waits on
 * someone else never reads as done). */
export interface OpenRequest {
  id: string;
  what: string;
  stand: string;
  next: string;
}

const GM_STAND: Record<GmStatus, [string, string]> = {
  requested: ["Requested", "Your account handler checks it today."],
  "sent-to-insurer": ["Sent to the insurer (demo)",
    "We will tell you when the insurer replies."],
  confirmed: ["Confirmed by the insurer (demo)",
    "The charge or credit is raised next."],
  invoiced: ["Charge invoiced", "See Payments to pay it."],
  credited: ["Credit recorded", "Your account handler applies it."],
  applied: ["Applied", "Nothing more to do."],
};

const KIND = { addition: "New joiner", newborn: "Newborn",
  deletion: "Leaver" } as const;

export function openRequests(gm: BrokerGmSlice, fleet: readonly FleetRequest[],
  companyId: string, fleetSteps: readonly FleetEndorsement[] = [])
  : OpenRequest[] {
  const people = companyAsked(gm, companyId).map((e) => {
    const [stand, next] = GM_STAND[e.status];
    return { id: e.id, what: `${KIND[e.kind as keyof typeof KIND] ??
      "Change"}: ${e.subjectName}`, stand, next };
  });
  const cars = fleet.filter((x) => x.companyId === companyId)
    .map((x): OpenRequest => {
      const what = `${x.kind === "fleet-add" ? "Add vehicle"
        : "Remove vehicle"}: ${x.plate}`;
      const step = fleetSteps.find((e) => e.id === x.endorsementId);
      if (step === undefined) {
        return { id: x.id, what, stand: "Requested",
          next: "Your account handler checks it today." };
      }
      if (step.undone) {
        return { id: x.id, what, stand: "Not going ahead",
          next: "Your account handler took it back. Ask again if you " +
            "still need it." };
      }
      const [stand, next] = GM_STAND[step.status];
      return { id: x.id, what, stand, next };
    });
  return [...people, ...cars];
}

/** The dependants in cover of an employee who leaves: they lose cover
 * with the employee, so the leaver request names them too. Empty for a
 * member who is not an employee. */
export const dependantsOf = (rows: readonly CensusRow[], leaver: CensusRow,
  today: string): CensusRow[] => leaver.relation !== "employee" ? []
  : rows.filter((r) => r.dependantOfId === leaver.id &&
    inCover(r, today) && r.leftOn === null);

/** How a vehicle's registration stands on the demo's day: already
 * ended, ending within 30 days (renew it), or fine. */
export type RegistrationState = "expired" | "renew" | null;

export const registrationState = (expiry: string, today: string)
  : RegistrationState => expiry < today ? "expired"
  : expiry <= addDays(today, 30) ? "renew" : null;

/** A group medical action marked as asked for by the company's
 * contact: the staff page then reads "Requested by the company". An
 * action with no endorsement (an undo) is left as it is. */
export const markedByCompany = <A extends BrokerGmAction>(a: A,
  contactName: string): A => "endorsement" in a
  ? { ...a, endorsement: { ...a.endorsement, requestedBy: contactName } }
  : a;
