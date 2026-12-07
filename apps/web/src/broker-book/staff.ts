import type { BrokerClient } from "../broker-clients/source";

/** A staff slot code of the data set (PR-01, AH-01, SM-01 ...). */
export type StaffSlot = BrokerClient["producer"];

/**
 * Who the broker's staff slots are (broker edition, OB1). The data set
 * names a producer and an account handler on every client by SLOT
 * (PR-01 .. PR-03, AH-01 .. AH-02); a signed-in person is a roster
 * person. This is the ONE table that joins them, so a seat, a CRM owner
 * and a client's producer always mean the same person.
 *
 * Five salespeople, one slot each, so every client has exactly one
 * account handler in the book of AH-01 or AH-02 and a producer in the
 * book of PR-01 to PR-03. The principal broker, the sales team manager
 * and the back office hold their own slots and own no client.
 * Pure data: no clock, no screen.
 */
export interface Salesperson {
  slot: StaffSlot;
  /** The roster person who signs in as this salesperson. */
  emp: string;
  /** What the person does in the sales team, in plain words. */
  job: "Producer" | "Account handler";
}

export const SALESPEOPLE: readonly Salesperson[] = [
  { slot: "AH-01", emp: "emp-017", job: "Account handler" },
  { slot: "AH-02", emp: "emp-019", job: "Account handler" },
  { slot: "PR-01", emp: "emp-018", job: "Producer" },
  { slot: "PR-02", emp: "emp-014", job: "Producer" },
  { slot: "PR-03", emp: "emp-007", job: "Producer" },
];

/** Every slot with the roster person behind it (the principal broker,
 * the sales team manager and the back office keep theirs). */
export const SLOT_EMP: Readonly<Record<StaffSlot, string>> = {
  "PB-01": "emp-001", "SM-01": "emp-016",
  "PR-01": "emp-018", "PR-02": "emp-014", "PR-03": "emp-007",
  "AH-01": "emp-017", "AH-02": "emp-019",
  "BO-01": "emp-026", "BO-02": "emp-027",
};

export const PRODUCER_SLOTS: readonly StaffSlot[] =
  ["PR-01", "PR-02", "PR-03"];
export const HANDLER_SLOTS: readonly StaffSlot[] = ["AH-01", "AH-02"];

/** The salesperson a roster person is, or null. */
export const salespersonOf = (emp: string | null): Salesperson | null =>
  SALESPEOPLE.find((s) => s.emp === emp) ?? null;

/** The slots a roster person holds (one for a salesperson). */
export const slotsOf = (emp: string | null): readonly StaffSlot[] =>
  SALESPEOPLE.filter((s) => s.emp === emp).map((s) => s.slot);

/** The roster person behind a slot. */
export const empOfSlot = (slot: StaffSlot): string => SLOT_EMP[slot];

/** Is this roster id someone who may be given an account? */
export const isSalesperson = (emp: string): boolean =>
  SALESPEOPLE.some((s) => s.emp === emp);

/** The salespeople who sign in as themselves rather than as a persona:
 * everyone but the Account handler persona (emp-017), who is already on
 * the main sign-in list. Empty outside the broker company. */
export const SIGN_IN_SALESPEOPLE: readonly Salesperson[] =
  SALESPEOPLE.filter((x) => x.emp !== "emp-017");

/**
 * The title a person goes by in the sales team, one per person, read by
 * the start screen, the sign-in list and the Assign list (OB2): a
 * salesperson's job from the table above, and the two sales leaders'.
 * Null for anyone else (their roster title stands).
 */
const LEADER_TITLE: Readonly<Record<string, string>> = {
  "emp-001": "Principal broker", "emp-016": "Sales team manager" };

export const titleOf = (emp: string): string | null =>
  salespersonOf(emp)?.job ?? LEADER_TITLE[emp] ?? null;
