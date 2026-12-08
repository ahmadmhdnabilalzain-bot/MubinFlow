/**
 * The sales pipeline port: how the projects, forecast and demo connector
 * modules read and write opportunities without importing the sales
 * pipeline folder (contract rule 3: a module is reached through a port,
 * and the port has a fallback when the owner is off). The owner wires
 * its implementation in its `install()` hook (crm/module.ts).
 *
 * The state a port reads and writes is the one in scope. A reducer or a
 * view runs its port calls inside `withOppState(state, fn)`, which gives
 * back the value and the state after any writes. So a reducer stays
 * pure: the same state gives the same result. With no port wired, or no
 * state in scope, reads are empty and writes return null.
 *
 * Names here avoid the owner's folder name on purpose: the one-way
 * dependency tests read every import path.
 */

/** One opportunity as the other modules see it. Amounts are fils. */
export interface OppRow {
  id: string;
  name: string;
  stage: string;
  amountFils: number;
  /** The day it is expected to close, YYYY-MM-DD. */
  closeBy: string;
  /** The month of `closeBy`, YYYY-MM. */
  expectedMonth: string;
  owner: string;
}

/** A pipeline stage: its kind, its chance and its name. */
export interface OppStage {
  id: string;
  kind: "open" | "won" | "lost";
  /** Chance of winning, 0 to 100. */
  probability: number;
  label: { en: string; ar: string };
}

/** A new opportunity from an outside system. `owner` becomes the
 * record's owner (the pipeline records one person on a create). */
export interface OppIn {
  externalId: string;
  name: string;
  /** The stage wanted; the record is moved there if the pipeline allows. */
  stage: string;
  amountFils: number;
  closeBy: string;
  owner: string;
  by: string;
  on: string;
  /** What the pipeline records as the note (the external id when left
   * out). */
  note?: string;
  /** The offer type wanted (the template's first when left out). */
  offerType?: string;
  /** The emirate custom value, when the template has the field. */
  emirate?: string;
  /** The company and contact the opportunity is for, made with it. */
  company?: { name: string; city: string };
  contact?: { name: string; title: string; email: string;
    phone: string };
  /** A task on the new opportunity, owned by `owner`. */
  task?: { subject: string; note: string; due: string };
}

/** A task on a company's record, for the person who owns the account.
 * The company is made in the pipeline when it has no record of it. */
export interface TaskIn {
  company: { name: string; city: string };
  subject: string;
  note: string;
  due: string;
  owner: string;
  by: string;
  on: string;
}

/** A new lead nobody owns yet, from a public request: it waits in "New
 * leads to assign" for the sales team manager. Made with its company,
 * contact, opportunity and one task, all unowned. */
export interface LeadIn {
  /** A stable key: the same key never makes a second lead. */
  key: string;
  name: string;
  /** The company's id in the pipeline when it is a client of the book
   * ("b-comp-cli-001"), else a key made for the prospect. */
  companyId: string;
  company: { name: string; city: string };
  contact: { name: string; title: string; email: string; phone: string };
  offerType: string;
  emirate: string;
  valueFils: number;
  closeBy: string;
  note: string;
  task: { subject: string; note: string; due: string };
  by: string;
  on: string;
}

/** The fields an update may change; the rest stay as they are. */
export interface OppPatch {
  name?: string;
  amountFils?: number;
  closeBy?: string;
}

export interface OppPort {
  /** Every opportunity, seeded rows and made ones. */
  opportunities(): readonly OppRow[];
  /** The stages of the template in force, in order. */
  stages(): readonly OppStage[];
  /** Where an opportunity is shown, for a link. */
  href(id: string): string;
  /** Makes an opportunity, then moves it to the stage asked for if the
   * pipeline allows. Returns the id and the stage it ended in, or null
   * when it could not be made. */
  addOpportunity(input: OppIn): { id: string; stage: string } | null;
  /** True when the record changed. */
  updateOpportunity(id: string, patch: OppPatch, by: string,
    on: string): boolean;
  /** True when the record moved. */
  moveOpportunity(id: string, stage: string, by: string,
    on: string): boolean;
  /** Makes an unowned lead with its opportunity and a task. Returns the
   * ids, or null when it could not be made. */
  addLead?(input: LeadIn): { leadId: string; oppId: string } | null;
  /** Makes a task on a company's record. True when it was made. */
  addTask?(input: TaskIn): boolean;
  /** The part of a state the pipeline keeps, to hand back after writes
   * made inside `withOppState`. Other parts are left to the caller. */
  takeState(state: unknown): object;
}

let wired: OppPort | null = null;

export const setOppPort = (p: OppPort | null): void => { wired = p; };
export const oppPort = (): OppPort | null => wired;

/** The state in scope. A box, so a port write replaces what it reads. */
export interface OppScope { state: unknown }

let scope: OppScope | null = null;

/** The scope in force, or null outside `withOppState`. */
export const oppScope = (): OppScope | null => scope;

/**
 * Runs `fn` with `s` as the state the port reads and writes. Returns
 * what `fn` returned and the state after its writes. Scopes nest: the
 * inner one wins until it ends.
 */
export function withOppState<S extends object, T>(s: S, fn: () => T):
  { value: T; state: S } {
  const outer = scope;
  const box: OppScope = { state: s };
  scope = box;
  try {
    return { value: fn(), state: box.state as S };
  } finally {
    scope = outer;
  }
}

/** The rows and stages of the state, read through the wired port. */
export function pipelineOf<S extends object>(s: S): {
  rows: readonly OppRow[];
  stages: readonly OppStage[];
} {
  return withOppState(s, () => ({
    rows: oppPort()?.opportunities() ?? [],
    stages: oppPort()?.stages() ?? [],
  })).value;
}
