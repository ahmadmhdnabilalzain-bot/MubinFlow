/**
 * Broker content, DB5 (messages). The announcement about National Day
 * eve: a broker closes its offices, not its branches. The shipped text
 * stays in wpe-messages.ts for the bank.
 */
import { registerContent } from "../content-registry";

registerContent("broker", "messages.branchNote",
  "Office teams: on the National Day eve the offices close at 13:00. " +
  "The roster has the cover shifts.");
