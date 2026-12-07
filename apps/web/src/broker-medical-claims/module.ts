import { defineModule } from "../kernel/define";
import { AREAS } from "./areas";

declare module "../demo/state" {
  interface SectionMap { "broker-medical-claims": true }
}

/**
 * Medical claims and pre-authorisation requests for the broker sector
 * (broker edition, W6). On for the broker only: `sectors` is the default
 * gate, so the bank, the insurer and the SME never see its link or page.
 * The title names no sector, because a seat that is refused sees it in
 * the "not on for your company" notice.
 * Read-only in this build: the status, the history and the follow-up log
 * come from the broker data set (F0b). It has no state of its own, so it
 * records no audit line.
 */
export default defineModule({
  id: "broker-medical-claims",
  title: "Medical claims and pre-authorisations",
  sectors: ["broker"],
  sections: ["broker-medical-claims"],
  areas: () => [{ group: "broker-medical-claims", areas: AREAS }],
});
