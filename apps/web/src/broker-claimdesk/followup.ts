/* The polite follow-up when a target passes (SIMULATED). Motor claims
   use the motor claims logic's own wording; medical claims get theirs. */
import type { Claim } from "@payroll/demo-data/broker/types";
import { followUpText } from "../motorclaims";
import type { FollowStep } from "./state";

const MEDICAL: Record<FollowStep, string> = {
  register: "registering",
  second: "the decision on",
};

export function followUpFor(c: Claim, deskName: string,
  step: FollowStep): string {
  if (c.kind === "motor") {
    return followUpText(deskName, c.claimNo,
      step === "register" ? "register" : "repair-order");
  }
  return `Dear ${deskName} claims team, a gentle reminder about `
    + `${MEDICAL[step]} ${c.kind === "pre_auth"
      ? "pre-authorisation request" : "claim"} ${c.claimNo}. `
    + "Could you please share an update? Thank you.";
}
