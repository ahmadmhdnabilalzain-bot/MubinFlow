import { defineModule } from "../kernel/define";
import { AREAS } from "./areas";
import { RENEWALS_SECTION } from "./routes";
import { renewalNotes, renewalTasks } from "./work";

declare module "../demo/state" {
  interface SectionMap { "broker-renewals": true }
}

/**
 * Broker renewals (W2): policies ending in the next 90 days with their
 * 45, 30 and 15 day reminders, and the lapse list. On for the broker
 * sector only (`sectors`); every other company sees no link and the
 * route refuses. Read-only: it derives everything from the broker data
 * set and sends nothing. It adds the producer's bell and To-do rows.
 */
export default defineModule({
  id: "broker-renewals",
  title: "Renewals",
  sectors: ["broker"],
  sections: [RENEWALS_SECTION],
  areas: () => [{ group: "broker-renewals", areas: AREAS }],
  notes: () => [
    { id: "broker-renewals", place: "main",
      provide: (d, s) => renewalNotes(d, s) },
  ],
  tasks: () => [
    { id: "broker-renewals", provide: (d, s) => renewalTasks(d, s) },
  ],
});
