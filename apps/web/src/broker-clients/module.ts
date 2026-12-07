import { defineModule } from "../kernel/define";
import { AREAS } from "./areas";

/**
 * Client 360 (broker edition, W1): one profile per client with contact
 * details, the household or company tree, vehicles, policies, claims,
 * quotations, the latest messages, consent, documents, a past-due banner
 * and cross-sell flags. Read only: it records nothing, so it has no
 * state slice and no audit line. On for the broker sector only.
 */
export default defineModule({
  id: "broker-clients",
  title: "Broker clients",
  sectors: ["broker"],
  areas: () => [{ group: "broker-clients", areas: AREAS }],
});
