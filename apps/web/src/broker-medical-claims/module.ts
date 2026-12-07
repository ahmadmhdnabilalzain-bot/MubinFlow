import { defineModule } from "../kernel/define";
import { AREAS } from "./areas";
import { medAuditDef, medSlice } from "./slice";

declare module "../demo/state" {
  interface SectionMap { "broker-medical-claims": true }
}

/**
 * Medical claims and pre-authorisation requests for the broker sector
 * (broker edition, W6). On for the broker only: `sectors` is the default
 * gate, so the bank, the insurer and the SME never see its link or page.
 * The title names no sector, because a seat that is refused sees it in
 * the "not on for your company" notice.
 * It owns the medical claim story (`state.ts`): each step a handler
 * records, and the administrator's answer as its own step, is an audited
 * demo store action. The claims list, page, desk and client app read
 * the status from it.
 */
export default defineModule({
  id: "broker-medical-claims",
  title: "Medical claims and pre-authorisations",
  sectors: ["broker"],
  sections: ["broker-medical-claims"],
  slices: () => [medSlice()],
  areas: () => [{ group: "broker-medical-claims", areas: AREAS }],
  audit: () => [medAuditDef()],
});
