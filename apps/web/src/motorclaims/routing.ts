/* Claim routing by plain rules. Unknowns go to the garage route with
   a note for the handler. */
import type {
  AccidentFacts, ClaimRequest, ClaimRoute, MotorPolicyTerms,
} from "./types";

export interface RouteResult {
  readonly route: ClaimRoute;
  readonly reason: string;
  /** Things the handler should look at, in order. */
  readonly handlerNotes: string[];
}

function outsidePolicy(terms: MotorPolicyTerms, date: string): boolean {
  /* ISO days compare correctly as text. */
  return date < terms.startDate || date > terms.endDate;
}

export function routeClaim(
  terms: MotorPolicyTerms,
  facts: AccidentFacts,
  request: ClaimRequest,
): RouteResult {
  const notes: string[] = [];
  if (facts.date === null) {
    notes.push("Accident date is not confirmed yet.");
  } else if (outsidePolicy(terms, facts.date)) {
    notes.push("Accident date is outside the policy period: check it.");
  }
  if (request === "car-destroyed") {
    return {
      route: "total-loss",
      reason: "The client says the car is destroyed.",
      handlerNotes: notes,
    };
  }
  if (request === "paid-already") {
    if (terms.cashSettlementAllowed) {
      return {
        route: "reimbursement",
        reason: "The client has paid already and the policy allows "
          + "cash settlement.",
        handlerNotes: notes,
      };
    }
    notes.push("The client has paid already, but the policy does not "
      + "allow cash settlement: explain this to the client.");
    return {
      route: "garage",
      reason: "The policy does not allow cash settlement.",
      handlerNotes: notes,
    };
  }
  if (request === "repair") {
    return {
      route: "garage",
      reason: "The client asks for the car to be repaired.",
      handlerNotes: notes,
    };
  }
  notes.push("What the client wants is not clear: ask them.");
  return {
    route: "garage",
    reason: "Not clear what the client asks for, so the garage route "
      + "is the starting point.",
    handlerNotes: notes,
  };
}
