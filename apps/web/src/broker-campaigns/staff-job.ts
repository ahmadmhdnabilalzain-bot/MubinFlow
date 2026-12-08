import { salespersonOf } from "../broker-book/staff";

/** What a roster person does in the sales team, from the slot table
 * (broker-book staff.ts), or a named seat of the brokerage. */
const SEATS: Readonly<Record<string, string>> = {
  "emp-001": "Principal broker", "emp-016": "Sales team manager",
};

export const jobOf = (emp: string): string | undefined =>
  SEATS[emp] ?? salespersonOf(emp)?.job;
